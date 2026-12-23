from typing import Any

from pydantic import BaseModel, Field


class InvitationConfig(BaseModel):
    title: str = Field(default='Notre mariage', max_length=160)
    partner_one: str = Field(default='', max_length=120)
    partner_two: str = Field(default='', max_length=120)
    event_date: str = Field(default='', max_length=40)
    event_time: str = Field(default='', max_length=40)
    venue: str = Field(default='', max_length=200)
    address: str = Field(default='', max_length=300)
    dress_code: str = Field(default='', max_length=160)
    message: str = Field(default='', max_length=1200)
    theme: str = Field(default='classic', max_length=40)
    format: str = Field(default='card', max_length=40)
    model: str = Field(default='classic', max_length=40)
    font: str = Field(default='serif', max_length=40)
    frame: str = Field(default='double', max_length=40)
    ornament: str = Field(default='flourish', max_length=40)
    accent: str = Field(default='', max_length=30)
    photo_data: str = Field(default='', max_length=4_000_000)
    background_image_data: str = Field(default='', max_length=4_000_000)
    music_data: str = Field(default='', max_length=6_000_000)
    playful: bool = False
    welcome_message: str = Field(default='T7adher... hedhi invitation mta3 3ersi! 😄', max_length=240)
    rsvp_contact: str = Field(default='', max_length=80)
    show_rsvp: bool = True
    show_countdown: bool = True
    program: list[dict[str, str]] = Field(default_factory=list, max_length=12)


class InvitationUpdate(BaseModel):
    config: InvitationConfig
    is_published: bool = True


class RsvpCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    attending: bool = True
    guests: int = Field(default=1, ge=1, le=30)
    message: str = Field(default='', max_length=400)


class InvitationResponse(BaseModel):
    code: str
    config: dict[str, Any]
    is_published: bool
    booking: dict[str, Any] | None = None
    rsvps: list[dict[str, Any]] = []
    rsvp_summary: dict[str, int] = {}
    updated_at: str | None = None
