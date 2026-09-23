package com.eduassess.submission.client;

import com.eduassess.submission.entity.Submission;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.discovery.DiscoveryClient;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;

@Component
public class EvaluationClient {

    private final DiscoveryClient discoveryClient;

    public EvaluationClient(
            DiscoveryClient discoveryClient) {

        this.discoveryClient = discoveryClient;
    }

    public void sendForEvaluation(
            Submission submission) {

        List<ServiceInstance> instances =
                discoveryClient.getInstances(
                        "EVALUATION-SERVICE"
                );

        if (instances == null ||
                instances.isEmpty()) {

            throw new RuntimeException(
                    "EVALUATION-SERVICE is not available in Eureka"
            );
        }

        ServiceInstance instance =
                instances.get(0);

        String evaluationUrl =
                "http://localhost:"
                        + instance.getPort()
                        + "/evaluations/auto";

        System.out.println(
                "Calling Evaluation Service at: "
                        + evaluationUrl
        );

        RestClient restClient =
                RestClient.create();

        restClient
                .post()
                .uri(evaluationUrl)
                .header(
                        "Content-Type",
                        "application/json"
                )
                .body(
                        new AutoEvaluationRequest(
                                submission.getId(),
                                submission.getExamId(),
                                submission.getStudentEmail(),
                                submission.getAnswers()
                        )
                )
                .retrieve()
                .toBodilessEntity();
    }

    private record AutoEvaluationRequest(
            Long submissionId,
            Long examId,
            String studentEmail,
            String answers
    ) {
    }
}