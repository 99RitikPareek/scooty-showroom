package com.showroom.showroom_backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class ShowroomBackendApplication {

	public static void main(String[] args) {
		SpringApplication.run(ShowroomBackendApplication.class, args);
	}

}
