package com.showroom.showroom_backend.service.impl;

import com.showroom.showroom_backend.entity.Enquiry;
import com.showroom.showroom_backend.entity.ServiceBooking;
import com.showroom.showroom_backend.entity.TestRide;
import com.showroom.showroom_backend.service.NotificationService;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

@Service
public class NotificationServiceImpl implements NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationServiceImpl.class);

    @Autowired(required = false)
    private JavaMailSender mailSender;

    @Value("${app.notification.admin-email:shriharisuzuki@gmail.com}")
    private String adminEmail;

    @Value("${app.notification.showroom-phone:+919425131697}")
    private String showroomPhone;

    @Value("${app.notification.showroom-address:Plot No 27, AB Rd, Kushmoda Chowki, Guna (M.P.)}")
    private String showroomAddress;

    @Value("${spring.mail.username:}")
    private String fromEmail;

    @Override
    @Async
    public void notifyAdminNewEnquiry(Enquiry enquiry) {
        String vehicleName = enquiry.getVehicle() != null ? enquiry.getVehicle().getName() : "General Vehicle";
        String subject = sanitizeHeader("New Customer Enquiry: " + vehicleName + " - " + enquiry.getCustomerName());

        String waLink = buildWhatsAppLink(
                enquiry.getPhone(),
                "Hello " + safeText(enquiry.getCustomerName(), "Customer")
                        + ", thank you for your enquiry regarding " + vehicleName
                        + " at Shri Hari Suzuki Guna. How can we assist you today?"
        );

        String htmlContent = """
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
                <div style="background: #e60012; color: #ffffff; padding: 16px 20px; font-size: 18px; font-weight: bold;">
                    SHRI HARI SUZUKI - NEW ENQUIRY RECEIVED
                </div>
                <div style="padding: 20px; color: #1e293b;">
                    <p>A new customer has submitted an enquiry on your showroom website:</p>
                    <table style="width: 100%%; border-collapse: collapse; margin: 15px 0;">
                        <tr style="background: #f8fafc;"><td style="padding: 8px 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0;">Customer Name:</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">%s</td></tr>
                        <tr><td style="padding: 8px 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0;">Phone:</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">%s</td></tr>
                        <tr style="background: #f8fafc;"><td style="padding: 8px 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0;">Email:</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">%s</td></tr>
                        <tr><td style="padding: 8px 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0;">Vehicle:</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">%s</td></tr>
                        <tr style="background: #f8fafc;"><td style="padding: 8px 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0;">Message:</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">%s</td></tr>
                    </table>
                    <div style="margin-top: 20px; text-align: center;">
                        <a href="%s" style="background: #25d366; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: bold; display: inline-block;">Reply Customer on WhatsApp</a>
                    </div>
                </div>
            </div>
            """.formatted(
                escapeHtml(enquiry.getCustomerName()),
                escapeHtml(enquiry.getPhone()),
                escapeHtml(safeText(enquiry.getEmail(), "N/A")),
                escapeHtml(vehicleName),
                escapeHtml(safeText(enquiry.getMessage(), "None")),
                escapeHtml(waLink)
            );

        sendHtmlEmail(adminEmail, subject, htmlContent);
    }

    @Override
    @Async
    public void notifyAdminNewTestRide(TestRide testRide) {
        String vehicleName = testRide.getVehicle() != null ? testRide.getVehicle().getName() : "Vehicle";
        String subject = sanitizeHeader("New Test Ride Booking: " + vehicleName + " - " + testRide.getCustomerName());

        String waLink = buildWhatsAppLink(
                testRide.getPhone(),
                "Hello " + safeText(testRide.getCustomerName(), "Customer")
                        + ", your Test Ride booking for " + vehicleName
                        + " on " + testRide.getPreferredDate()
                        + " at " + safeText(testRide.getPreferredTime(), "Not specified")
                        + " has been received at Shri Hari Suzuki Guna!"
        );

        String htmlContent = """
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
                <div style="background: #2563eb; color: #ffffff; padding: 16px 20px; font-size: 18px; font-weight: bold;">
                    SHRI HARI SUZUKI - TEST RIDE REQUESTED
                </div>
                <div style="padding: 20px; color: #1e293b;">
                    <p>A new Test Ride booking request has arrived:</p>
                    <table style="width: 100%%; border-collapse: collapse; margin: 15px 0;">
                        <tr style="background: #f8fafc;"><td style="padding: 8px 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0;">Customer Name:</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">%s</td></tr>
                        <tr><td style="padding: 8px 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0;">Phone:</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">%s</td></tr>
                        <tr style="background: #f8fafc;"><td style="padding: 8px 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0;">Email:</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">%s</td></tr>
                        <tr><td style="padding: 8px 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0;">Vehicle:</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">%s</td></tr>
                        <tr style="background: #f8fafc;"><td style="padding: 8px 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0;">Preferred Date &amp; Time:</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">%s @ %s</td></tr>
                        <tr><td style="padding: 8px 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0;">Message:</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">%s</td></tr>
                    </table>
                    <div style="margin-top: 20px; text-align: center;">
                        <a href="%s" style="background: #25d366; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: bold; display: inline-block;">Confirm Test Ride on WhatsApp</a>
                    </div>
                </div>
            </div>
            """.formatted(
                escapeHtml(testRide.getCustomerName()),
                escapeHtml(testRide.getPhone()),
                escapeHtml(safeText(testRide.getEmail(), "N/A")),
                escapeHtml(vehicleName),
                escapeHtml(String.valueOf(testRide.getPreferredDate())),
                escapeHtml(safeText(testRide.getPreferredTime(), "Not specified")),
                escapeHtml(safeText(testRide.getMessage(), "None")),
                escapeHtml(waLink)
            );

        sendHtmlEmail(adminEmail, subject, htmlContent);
    }

    @Override
    @Async
    public void notifyAdminNewServiceBooking(ServiceBooking booking) {
        String vehicleInfo = (booking.getVehicleModel() != null ? booking.getVehicleModel() : "Vehicle")
                + (booking.getRegistrationNumber() != null ? " (" + booking.getRegistrationNumber() + ")" : "");
        String subject = sanitizeHeader("New Service Booking: " + booking.getBookingCode() + " - " + booking.getCustomerName());

        String waLink = buildWhatsAppLink(
                booking.getPhone(),
                "Hello " + safeText(booking.getCustomerName(), "Customer")
                        + ", your Service appointment (Code: " + booking.getBookingCode() + ") for " + vehicleInfo
                        + " on " + booking.getPreferredDate()
                        + " (" + safeText(booking.getPreferredTimeSlot(), "Slot") + ") has been received at Shri Hari Suzuki Guna!"
        );

        String htmlContent = """
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
                <div style="background: #0f172a; color: #ffffff; padding: 16px 20px; font-size: 18px; font-weight: bold;">
                    SHRI HARI SUZUKI - NEW SERVICE BOOKING
                </div>
                <div style="padding: 20px; color: #1e293b;">
                    <p>A new Vehicle Service booking request has been submitted:</p>
                    <table style="width: 100%%; border-collapse: collapse; margin: 15px 0;">
                        <tr style="background: #f8fafc;"><td style="padding: 8px 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0;">Booking Code:</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; font-weight: bold; color: #e60012;">%s</td></tr>
                        <tr><td style="padding: 8px 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0;">Customer Name:</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">%s</td></tr>
                        <tr style="background: #f8fafc;"><td style="padding: 8px 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0;">Phone:</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">%s</td></tr>
                        <tr><td style="padding: 8px 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0;">Email:</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">%s</td></tr>
                        <tr style="background: #f8fafc;"><td style="padding: 8px 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0;">Vehicle Model / Reg:</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">%s</td></tr>
                        <tr><td style="padding: 8px 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0;">Service Type:</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">%s</td></tr>
                        <tr style="background: #f8fafc;"><td style="padding: 8px 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0;">Preferred Date &amp; Slot:</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">%s @ %s</td></tr>
                        <tr><td style="padding: 8px 12px; font-weight: bold; border-bottom: 1px solid #e2e8f0;">Notes:</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">%s</td></tr>
                    </table>
                    <div style="margin-top: 20px; text-align: center;">
                        <a href="%s" style="background: #25d366; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: bold; display: inline-block;">Confirm Service on WhatsApp</a>
                    </div>
                </div>
            </div>
            """.formatted(
                escapeHtml(booking.getBookingCode()),
                escapeHtml(booking.getCustomerName()),
                escapeHtml(booking.getPhone()),
                escapeHtml(safeText(booking.getEmail(), "N/A")),
                escapeHtml(vehicleInfo),
                escapeHtml(safeText(booking.getServiceType(), "General Service")),
                escapeHtml(String.valueOf(booking.getPreferredDate())),
                escapeHtml(safeText(booking.getPreferredTimeSlot(), "Not specified")),
                escapeHtml(safeText(booking.getNotes(), "None")),
                escapeHtml(waLink)
            );

        sendHtmlEmail(adminEmail, subject, htmlContent);
    }

    @Override
    @Async
    public void notifyCustomerEnquiryStatus(Enquiry enquiry, String oldStatus, String newStatus) {
        if (enquiry.getEmail() == null || enquiry.getEmail().isBlank()) {
            log.info("No customer email provided for enquiry ID: {}", enquiry.getId());
            return;
        }

        String vehicleName = enquiry.getVehicle() != null ? enquiry.getVehicle().getName() : "Vehicle";
        String subject = sanitizeHeader("Shri Hari Suzuki - Enquiry Status Updated: " + newStatus);

        String htmlContent = """
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
                <div style="background: #e60012; color: #ffffff; padding: 16px 20px; font-size: 18px; font-weight: bold;">
                    SHRI HARI SUZUKI - ENQUIRY UPDATE
                </div>
                <div style="padding: 20px; color: #1e293b;">
                    <p>Dear <strong>%s</strong>,</p>
                    <p>Your enquiry regarding <strong>%s</strong> has been updated by our showroom team.</p>
                    <div style="background: #f1f5f9; padding: 14px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #e60012;">
                        <p style="margin: 0; font-size: 14px;">Current Status: <strong style="color: #e60012; font-size: 16px;">%s</strong></p>
                    </div>
                    <p>Our sales team is ready to assist you. If you have any further questions, feel free to contact us or visit our showroom!</p>
                    <p style="margin-top: 20px; font-size: 13px; color: #64748b;">Shri Hari Suzuki Showroom<br>%s<br>Phone: %s</p>
                </div>
            </div>
            """.formatted(
                escapeHtml(enquiry.getCustomerName()),
                escapeHtml(vehicleName),
                escapeHtml(newStatus),
                escapeHtml(showroomAddress),
                escapeHtml(showroomPhone)
            );

        sendHtmlEmail(enquiry.getEmail(), subject, htmlContent);
    }

    @Override
    @Async
    public void notifyCustomerTestRideStatus(TestRide testRide, String oldStatus, String newStatus) {
        if (testRide.getEmail() == null || testRide.getEmail().isBlank()) {
            log.info("No customer email provided for test ride ID: {}", testRide.getId());
            return;
        }

        String vehicleName = testRide.getVehicle() != null ? testRide.getVehicle().getName() : "Vehicle";
        String subject = sanitizeHeader("Shri Hari Suzuki - Test Ride Booking Status: " + newStatus);

        String htmlContent = """
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
                <div style="background: #2563eb; color: #ffffff; padding: 16px 20px; font-size: 18px; font-weight: bold;">
                    SHRI HARI SUZUKI - TEST RIDE UPDATE
                </div>
                <div style="padding: 20px; color: #1e293b;">
                    <p>Dear <strong>%s</strong>,</p>
                    <p>Your Test Ride booking request for <strong>%s</strong> (%s @ %s) has been updated.</p>
                    <div style="background: #eff6ff; padding: 14px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #2563eb;">
                        <p style="margin: 0; font-size: 14px;">Booking Status: <strong style="color: #2563eb; font-size: 16px;">%s</strong></p>
                    </div>
                    <p>We look forward to giving you an exciting test ride experience! Please carry a valid driving license during your visit.</p>
                    <p style="margin-top: 20px; font-size: 13px; color: #64748b;">Shri Hari Suzuki Showroom<br>%s<br>Phone: %s</p>
                </div>
            </div>
            """.formatted(
                escapeHtml(testRide.getCustomerName()),
                escapeHtml(vehicleName),
                escapeHtml(String.valueOf(testRide.getPreferredDate())),
                escapeHtml(safeText(testRide.getPreferredTime(), "Not specified")),
                escapeHtml(newStatus),
                escapeHtml(showroomAddress),
                escapeHtml(showroomPhone)
            );

        sendHtmlEmail(testRide.getEmail(), subject, htmlContent);
    }

    @Override
    @Async
    public void notifyCustomerServiceBookingStatus(ServiceBooking booking, String oldStatus, String newStatus) {
        if (booking.getEmail() == null || booking.getEmail().isBlank()) {
            log.info("No customer email provided for service booking ID: {}", booking.getId());
            return;
        }

        String vehicleInfo = (booking.getVehicleModel() != null ? booking.getVehicleModel() : "Vehicle")
                + (booking.getRegistrationNumber() != null ? " (" + booking.getRegistrationNumber() + ")" : "");
        String subject = sanitizeHeader("Shri Hari Suzuki - Service Booking Status: " + newStatus + " [" + booking.getBookingCode() + "]");

        String costInfo = booking.getEstimatedCost() != null ? "Rs. " + booking.getEstimatedCost() : "N/A";
        String notesInfo = safeText(booking.getAdminNotes(), "None");

        String htmlContent = """
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
                <div style="background: #0f172a; color: #ffffff; padding: 16px 20px; font-size: 18px; font-weight: bold;">
                    SHRI HARI SUZUKI - SERVICE BOOKING UPDATE
                </div>
                <div style="padding: 20px; color: #1e293b;">
                    <p>Dear <strong>%s</strong>,</p>
                    <p>Your Service Booking <strong>%s</strong> for <strong>%s</strong> (%s @ %s) status has been updated by our service center.</p>
                    <div style="background: #f8fafc; padding: 14px; border-radius: 6px; margin: 15px 0; border-left: 4px solid #e60012;">
                        <p style="margin: 0; font-size: 14px;">Booking Code: <strong>%s</strong></p>
                        <p style="margin: 4px 0 0; font-size: 14px;">Current Status: <strong style="color: #e60012; font-size: 16px;">%s</strong></p>
                        <p style="margin: 4px 0 0; font-size: 14px;">Estimated Cost: <strong>%s</strong></p>
                        <p style="margin: 4px 0 0; font-size: 14px;">Technician Notes: <em>%s</em></p>
                    </div>
                    <p>Thank you for choosing Shri Hari Suzuki Service Center Guna!</p>
                    <p style="margin-top: 20px; font-size: 13px; color: #64748b;">Shri Hari Suzuki Service Center<br>%s<br>Phone: %s</p>
                </div>
            </div>
            """.formatted(
                escapeHtml(booking.getCustomerName()),
                escapeHtml(booking.getBookingCode()),
                escapeHtml(vehicleInfo),
                escapeHtml(String.valueOf(booking.getPreferredDate())),
                escapeHtml(safeText(booking.getPreferredTimeSlot(), "Slot")),
                escapeHtml(booking.getBookingCode()),
                escapeHtml(newStatus),
                escapeHtml(costInfo),
                escapeHtml(notesInfo),
                escapeHtml(showroomAddress),
                escapeHtml(showroomPhone)
            );

        sendHtmlEmail(booking.getEmail(), subject, htmlContent);
    }

    private String buildWhatsAppLink(String rawPhone, String message) {
        String cleanPhone = rawPhone != null ? rawPhone.replaceAll("[^0-9]", "") : "";
        if (cleanPhone.startsWith("91") && cleanPhone.length() > 10) {
            cleanPhone = cleanPhone.substring(2);
        }
        return "https://wa.me/91" + cleanPhone + "?text=" + URLEncoder.encode(message, StandardCharsets.UTF_8);
    }

    private String escapeHtml(String input) {
        return HtmlUtils.htmlEscape(input != null ? input : "");
    }

    private String safeText(String value, String fallback) {
        return (value != null && !value.isBlank()) ? value : fallback;
    }

    private String sanitizeHeader(String value) {
        return value == null ? "" : value.replaceAll("[\\r\\n]+", " ").trim();
    }

    private void sendHtmlEmail(String toEmail, String subject, String htmlContent) {
        if (mailSender == null) {
            log.info("[NOTIFICATION LOG] MailSender not configured. Email to {} | Subject: {}", toEmail, subject);
            return;
        }

        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            String senderAddress = (fromEmail != null && !fromEmail.isBlank()) ? fromEmail : "shriharisuzuki@gmail.com";
            helper.setFrom(senderAddress, "Shri Hari Suzuki Showroom");
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(htmlContent, true);

            mailSender.send(mimeMessage);
            log.info("Successfully sent notification email to: {} | Subject: {}", toEmail, subject);
        } catch (Exception e) {
            log.error("Failed to send email to {}: {}", toEmail, e.getMessage());
        }
    }
}
