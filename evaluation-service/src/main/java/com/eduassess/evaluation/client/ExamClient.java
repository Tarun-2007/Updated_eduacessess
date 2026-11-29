package com.eduassess.evaluation.client;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.discovery.DiscoveryClient;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;

@Component
public class ExamClient {
    private final DiscoveryClient discoveryClient;
    private final ObjectMapper objectMapper;
    private final String examServiceUrl;
    private final String internalServiceToken;

    public ExamClient(DiscoveryClient discoveryClient,
                      ObjectMapper objectMapper,
                      @Value("${EXAM_SERVICE_URL:}") String examServiceUrl,
                      @Value("${INTERNAL_SERVICE_TOKEN:local-demo-token-change-me}") String internalServiceToken) {
        this.discoveryClient = discoveryClient;
        this.objectMapper = objectMapper;
        this.examServiceUrl = examServiceUrl;
        this.internalServiceToken = internalServiceToken;
    }

    public JsonNode getQuestions(Long examId) {
        String url;
        if (examServiceUrl == null || examServiceUrl.isBlank()) {
            List<ServiceInstance> instances = discoveryClient.getInstances("EXAM-SERVICE");
            if (instances == null || instances.isEmpty()) {
                throw new RuntimeException("EXAM-SERVICE is not available in Eureka");
            }
            url = instances.get(0).getUri().resolve("/internal/exams/" + examId + "/questions").toString();
        } else {
            url = examServiceUrl.replaceAll("/$", "") + "/internal/exams/" + examId + "/questions";
        }

        String response = RestClient.create()
                .get()
                .uri(url)
                .header("X-Internal-Service-Token", internalServiceToken)
                .retrieve()
                .body(String.class);
        try {
            return objectMapper.readTree(response);
        } catch (Exception e) {
            throw new RuntimeException("Unable to read questions from Exam Service", e);
        }
    }
}