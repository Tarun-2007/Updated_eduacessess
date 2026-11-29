package com.eduassess.submission.client;

import com.eduassess.submission.entity.Submission;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.discovery.DiscoveryClient;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;

@Component
public class EvaluationClient {
    private final DiscoveryClient discoveryClient;
    private final String evaluationServiceUrl;
    private final String internalServiceToken;

    public EvaluationClient(DiscoveryClient discoveryClient,
                            @Value("${EVALUATION_SERVICE_URL:}") String evaluationServiceUrl,
                            @Value("${INTERNAL_SERVICE_TOKEN:local-demo-token-change-me}") String internalServiceToken) {
        this.discoveryClient = discoveryClient;
        this.evaluationServiceUrl = evaluationServiceUrl;
        this.internalServiceToken = internalServiceToken;
    }

    public void sendForEvaluation(Submission submission) {
        String url;
        if (evaluationServiceUrl == null || evaluationServiceUrl.isBlank()) {
            List<ServiceInstance> instances = discoveryClient.getInstances("EVALUATION-SERVICE");
            if (instances == null || instances.isEmpty()) {
                throw new RuntimeException("EVALUATION-SERVICE is not available in Eureka");
            }
            url = instances.get(0).getUri().resolve("/evaluations/auto").toString();
        } else {
            url = evaluationServiceUrl.replaceAll("/$", "") + "/evaluations/auto";
        }

        RestClient.create()
                .post()
                .uri(url)
                .header("X-Internal-Service-Token", internalServiceToken)
                .body(new AutoEvaluationRequest(
                        submission.getId(),
                        submission.getExamId(),
                        submission.getStudentEmail(),
                        submission.getAnswers()))
                .retrieve()
                .toBodilessEntity();
    }

    private record AutoEvaluationRequest(Long submissionId, Long examId, String studentEmail, String answers) {
    }
}