from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class LeadCreate(BaseModel):
    orgName: str = Field(..., min_length=2, max_length=200)
    orgType: str = Field(..., min_length=2, max_length=80)
    therapeuticArea: str = Field(..., min_length=2, max_length=80)
    productInterest: Optional[str] = Field(default="", max_length=120)
    orderPotential: str = Field(..., min_length=2, max_length=80)
    intent: str = Field(..., min_length=2, max_length=80)
    territory: str = Field(..., min_length=2, max_length=80)
    email: str = Field(..., min_length=3, max_length=160)
    phone: Optional[str] = Field(default="", max_length=40)
    consent: bool = False
    followUpDate: Optional[str] = None
    allowDuplicate: bool = False
    leadSource: str = Field(default="Website Enquiry", min_length=2, max_length=80)
    notes: Optional[str] = Field(default="", max_length=1000)


class LeadUpdate(BaseModel):
    status: Optional[str] = None
    consent: Optional[bool] = None
    followUpDate: Optional[str] = None
    productInterest: Optional[str] = None
    assignedRepId: Optional[str] = None
    leadSource: Optional[str] = None
    notes: Optional[str] = None


class ReassignRequest(BaseModel):
    repId: str = Field(..., min_length=1, max_length=60)
    reason: Optional[str] = Field(default="", max_length=300)


class CsvImportRequest(BaseModel):
    filename: str = Field(default="leads_import.csv", min_length=1, max_length=160)
    csvContent: str = Field(..., min_length=5, max_length=500000)
    defaultLeadSource: str = Field(default="CSV Import", min_length=2, max_length=80)
    previewOnly: bool = True
    allowDuplicates: bool = False


class LeadOut(BaseModel):
    id: str
    orgName: str
    orgType: str
    therapeuticArea: str
    productInterest: str
    orderPotential: str
    intent: str
    territory: str
    email: str
    phone: str
    aiScore: int
    assignedRepId: Optional[str]
    status: str
    approvalStatus: str
    aiReason: str
    submittedAt: str
    followUpDate: Optional[str]
    lastActivityAt: str
    consent: bool
    scoreBreakdown: Dict[str, int]
    isDue: bool = False
    isOverdue: bool = False
    stalledReason: Optional[str] = None


class ExtractRequest(BaseModel):
    text: str = Field(..., min_length=5, max_length=4000)


class ExtractionDraft(BaseModel):
    orgName: Optional[str] = None
    orgType: Optional[str] = None
    territory: Optional[str] = None
    therapeuticArea: Optional[str] = None
    productInterest: Optional[str] = None
    intent: Optional[str] = None
    supportingText: Dict[str, str] = Field(default_factory=dict)
    provider: Literal["openrouter", "gemini", "openai", "ollama", "offline"]
    modelUsed: Optional[str] = None
    fallbackReason: Optional[str] = None


class LeadBriefResponse(BaseModel):
    leadId: str
    summary: str
    supportingFacts: List[str]
    nextBestAction: str
    recommendedAction: str = ""
    actionReason: str = ""
    recommendedChannel: str = ""
    suggestedFollowUpDate: Optional[str] = None
    priorityLevel: str = "Medium"
    assignedRepName: Optional[str] = None
    opportunityContext: str = ""
    complianceRestrictions: List[str] = Field(default_factory=list)
    emailDraft: Optional[str] = None
    contactAllowed: bool
    allowedChannels: List[str]
    allowedInternalActions: List[str]
    policyReason: str
    provider: Literal["openrouter", "gemini", "openai", "ollama", "offline"]
    modelUsed: Optional[str] = None
    fallbackReason: Optional[str] = None


class InteractionCreate(BaseModel):
    channel: str = Field(..., min_length=2, max_length=60)
    notes: str = Field(..., min_length=2, max_length=1000)
    approved: bool = True


class NotificationOut(BaseModel):
    id: str
    repId: str
    repName: Optional[str] = None
    leadId: str
    orgName: Optional[str] = None
    eventType: str
    message: str
    isRead: bool
    createdAt: str


class ExecutiveLoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=120)
    password: str = Field(..., min_length=1, max_length=120)
