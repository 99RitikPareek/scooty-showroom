package com.showroom.showroom_backend;

import com.showroom.showroom_backend.entity.Enquiry;
import com.showroom.showroom_backend.entity.Vehicle;
import com.showroom.showroom_backend.service.impl.NotificationServiceImpl;
import jakarta.mail.Multipart;
import jakarta.mail.Part;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Properties;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;

class NotificationServiceTest {

    @Test
    void notifyAdminNewEnquiryFormatsCssPercentAndEscapesHtml() throws Exception {
        AtomicReference<MimeMessage> sentMessage = new AtomicReference<>();
        JavaMailSenderImpl mailSender = new JavaMailSenderImpl() {
            @Override
            public MimeMessage createMimeMessage() {
                return new MimeMessage(Session.getInstance(new Properties()));
            }

            @Override
            public void send(MimeMessage mimeMessage) throws MailException {
                sentMessage.set(mimeMessage);
            }
        };

        NotificationServiceImpl service = new NotificationServiceImpl();
        ReflectionTestUtils.setField(service, "mailSender", mailSender);
        ReflectionTestUtils.setField(service, "adminEmail", "admin@example.com");
        ReflectionTestUtils.setField(service, "showroomPhone", "+919425131697");
        ReflectionTestUtils.setField(service, "showroomAddress", "Guna Showroom");
        ReflectionTestUtils.setField(service, "fromEmail", "noreply@example.com");

        Vehicle vehicle = new Vehicle();
        vehicle.setName("Access 125");

        Enquiry enquiry = new Enquiry();
        enquiry.setVehicle(vehicle);
        enquiry.setCustomerName("<script>alert('xss')</script>");
        enquiry.setPhone("9876543210");
        enquiry.setEmail("user@example.com");
        enquiry.setMessage("Hello <b>world</b>");

        service.notifyAdminNewEnquiry(enquiry);

        MimeMessage message = sentMessage.get();
        assertThat(message).isNotNull();
        message.saveChanges();
        String body = extractHtmlBody(message);
        assertThat(body).contains("width: 100%");
        assertThat(body).contains("&lt;script&gt;alert(&#39;xss&#39;)&lt;/script&gt;");
        assertThat(body).doesNotContain("<script>alert");
    }

    private String extractHtmlBody(Part part) throws Exception {
        if (part.isMimeType("text/html")) {
            return part.getContent().toString();
        }
        Object content = part.getContent();
        if (content instanceof Multipart multipart) {
            for (int i = 0; i < multipart.getCount(); i++) {
                String found = extractHtmlBody(multipart.getBodyPart(i));
                if (found != null) {
                    return found;
                }
            }
        }
        return null;
    }
}
