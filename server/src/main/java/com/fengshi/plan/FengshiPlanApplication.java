package com.fengshi.plan;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class FengshiPlanApplication {

    public static void main(String[] args) {
        SpringApplication.run(FengshiPlanApplication.class, args);
    }
}
