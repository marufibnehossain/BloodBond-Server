export const formatDonationRequest = (request, includePrivateFields = true) => ({
    id: request._id.toString(),
    requesterId: request.requesterId.toString(),
    requesterName: request.requesterName,
    ...(includePrivateFields ? { requesterEmail: request.requesterEmail } : {}),
    recipientName: request.recipientName,
    recipientDistrict: request.recipientDistrict,
    recipientUpazila: request.recipientUpazila,
    hospitalName: request.hospitalName,
    fullAddress: request.fullAddress,
    bloodGroup: request.bloodGroup,
    donationDate: request.donationDate,
    donationTime: request.donationTime,
    requestMessage: request.requestMessage,
    status: request.status,
    donor: includePrivateFields && request.donor ? {
        id: request.donor.id.toString(),
        name: request.donor.name,
        email: request.donor.email,
        confirmedAt: request.donor.confirmedAt
    } : null,
    createdAt: request.createdAt,
    updatedAt: request.updatedAt
});

export const canManageAllRequests = (user) => user.status === "active" && ["admin", "volunteer"].includes(user.role);

export const isRequestOwner = (request, user) => request.requesterId.toString() === user._id.toString();

export const formatPublicDonationRequest = (request) => ({
    id: request._id.toString(),
    recipientName: request.recipientName,
    recipientDistrict: request.recipientDistrict,
    recipientUpazila: request.recipientUpazila,
    bloodGroup: request.bloodGroup,
    donationDate: request.donationDate,
    donationTime: request.donationTime,
    status: request.status
});