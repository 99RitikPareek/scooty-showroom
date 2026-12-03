package com.showroom.showroom_backend.service;

import com.showroom.showroom_backend.entity.Enquiry;
import com.showroom.showroom_backend.entity.ServiceBooking;
import com.showroom.showroom_backend.entity.TestRide;

public interface NotificationService {

    void notifyAdminNewEnquiry(Enquiry enquiry);

    void notifyAdminNewTestRide(TestRide testRide);

    void notifyAdminNewServiceBooking(ServiceBooking booking);

    void notifyCustomerEnquiryStatus(Enquiry enquiry, String oldStatus, String newStatus);

    void notifyCustomerTestRideStatus(TestRide testRide, String oldStatus, String newStatus);

    void notifyCustomerServiceBookingStatus(ServiceBooking booking, String oldStatus, String newStatus);
}
