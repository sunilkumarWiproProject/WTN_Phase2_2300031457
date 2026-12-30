package com.exam.common.kafka;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

/**
 * Declares every Kafka topic of the system. Spring's KafkaAdmin creates any that are
 * missing when a Kafka-enabled service starts, so consumers never wait on unknown topics.
 */
@Configuration
@ConditionalOnClass(NewTopic.class)
public class KafkaTopicsConfig {

    public static final String USER_REGISTERED = "user-registered";
    public static final String EXAM_SCHEDULED = "exam-scheduled";
    public static final String EXAM_SUBMITTED = "exam-submitted";
    public static final String RESULT_PUBLISHED = "result-published";
    public static final String USER_STATUS_CHANGED = "user-status-changed";

    @Bean
    NewTopic userStatusChangedTopic() {
        return TopicBuilder.name(USER_STATUS_CHANGED).partitions(1).replicas(1).build();
    }

    @Bean
    NewTopic userRegisteredTopic() {
        return TopicBuilder.name(USER_REGISTERED).partitions(1).replicas(1).build();
    }

    @Bean
    NewTopic examScheduledTopic() {
        return TopicBuilder.name(EXAM_SCHEDULED).partitions(1).replicas(1).build();
    }

    @Bean
    NewTopic examSubmittedTopic() {
        return TopicBuilder.name(EXAM_SUBMITTED).partitions(1).replicas(1).build();
    }

    @Bean
    NewTopic resultPublishedTopic() {
        return TopicBuilder.name(RESULT_PUBLISHED).partitions(1).replicas(1).build();
    }
}
