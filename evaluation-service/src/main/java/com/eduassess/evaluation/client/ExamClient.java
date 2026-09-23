package com.eduassess.evaluation.client;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.discovery.DiscoveryClient;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;

@Component
public class ExamClient {

    private final DiscoveryClient discoveryClient;
    private final ObjectMapper objectMapper;

    public ExamClient(DiscoveryClient discoveryClient,
                      ObjectMapper objectMapper) {
        this.discoveryClient = discoveryClient;
        this.objectMapper = objectMapper;
    }

    public JsonNode getQuestions(Long examId) {

        List<ServiceInstance> instances =
                discoveryClient.getInstances("EXAM-SERVICE");

        if (instances == null || instances.isEmpty()) {
            throw new RuntimeException(
                    "EXAM-SERVICE is not available in Eureka"
            );
        }

        ServiceInstance instance = instances.get(0);

        String url =
                "http://localhost:"
                        + instance.getPort()
                        + "/exams/"
                        + examId
                        + "/questions";

        System.out.println(
                "Evaluation Service calling Exam Service: "
                        + url
        );

        String response =
                RestClient.create()
                        .get()
                        .uri(url)
                        .retrieve()
                        .body(String.class);

        try {
            return objectMapper.readTree(response);
        } catch (Exception e) {
            throw new RuntimeException(
                    "Unable to read questions from Exam Service",
                    e
            );
        }
    }
}