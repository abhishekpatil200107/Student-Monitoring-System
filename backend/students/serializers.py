from rest_framework import serializers

from .models import Student


class StudentSerializer(serializers.ModelSerializer):
    account_status = serializers.CharField(source="user.account_status", read_only=True)
    email_verified = serializers.BooleanField(source="user.email_verified", read_only=True)
    phone_verified = serializers.BooleanField(source="user.phone_verified", read_only=True)

    class Meta:
        model = Student
        fields = "__all__"
        read_only_fields = ["user"]