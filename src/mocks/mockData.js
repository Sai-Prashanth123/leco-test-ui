// Mock data for static frontend development (VITE_USE_MOCK=true)

export const MOCK_USER = {
  id: 'user-001',
  _id: 'user-001',
  firstName: 'Sarah',
  lastName: 'Mitchell',
  email: 'attorney@demo.com',
  role: 'attorney',
  firm: 'Smith & Associates Law Firm',
};

export const MOCK_PARALEGAL_USER = {
  id: 'user-002',
  _id: 'user-002',
  firstName: 'James',
  lastName: 'Rivera',
  email: 'paralegal@demo.com',
  role: 'paralegal',
  firm: 'Smith & Associates Law Firm',
};

export const MOCK_TOKEN = 'mock-jwt-token-for-static-frontend';

export const MOCK_CASES = [
  {
    id: 'case-001',
    requisitionId: '000001-JohnSmith',
    caseName: 'Smith v. Johnson - Auto Accident',
    clientName: 'John Smith',
    clientEmail: 'john.smith@example.com',
    incidentType: 'Motor Vehicle',
    status: 'IN_PROGRESS',
    createdAt: '2024-12-15T10:00:00Z',
    updatedAt: '2026-04-09T10:00:00Z',
    dateOfBirth: '1985-06-15',
    phone: '555-0101',
    address: '123 Main St, Springfield, IL 62701',
    incidentDate: '2024-12-10',
    incidentLocation: 'Intersection of Oak St and Maple Ave, Springfield, IL',
    incidentDescription:
      'Client was stopped at a red light when rear-ended by a distracted driver traveling at approximately 35 mph.',
    injuryDescription: 'Cervical whiplash, lower back strain, tension headaches',
    medicalTreatment:
      'Emergency room visit at Springfield General, physical therapy 3x/week for 8 weeks, chiropractic care',
    currentSymptoms: 'Persistent neck pain, occasional headaches, difficulty sleeping',
    clientNarrative:
      'On December 10, 2024, I was driving home from work on Oak Street. I had come to a complete stop at the red light at the intersection of Maple Avenue when I suddenly felt a violent impact from behind. The force was strong enough to cause my head to snap backward and forward. I immediately felt pain in my neck and lower back. I called 911 and waited for the police. The other driver, Mr. Johnson, admitted he was looking at his phone.',
    plaintiffBiography:
      'John Smith, age 39, is a senior software engineer employed at TechCorp Inc., earning $120,000 annually. He is married to Jennifer Smith and has two children, ages 8 and 11. He resides at 123 Main St, Springfield, IL. Prior to the incident, Mr. Smith was an active individual who regularly exercised, ran 5Ks, and coached his son\'s youth soccer team. The injuries have severely limited his ability to engage in these activities and have impacted his ability to sit comfortably for extended work sessions.',
    liabilityDescription:
      'The defendant, Robert Johnson, failed to maintain proper lookout and was operating his vehicle while distracted by a mobile device. The Springfield Police Department report (Exhibit A) confirms Mr. Johnson received a citation for following too closely (625 ILCS 5/11-710) and distracted driving (625 ILCS 5/12-610.2). Traffic camera footage from the intersection supports our client\'s account. Multiple witnesses corroborate that Mr. Johnson did not brake prior to impact.',
    injuryMedicalInfo:
      'Mr. Smith sustained cervical whiplash (ICD-10: S13.4XXA) and lumbar strain (ICD-10: S39.012A). He was treated at Springfield General Hospital ER on December 10, 2024. Cervical MRI dated December 20, 2024 revealed C5-C6 disc herniation. He has completed 24 physical therapy sessions under Dr. Patricia Lee, PT and 12 chiropractic adjustments with Dr. James Park, DC. Treating physician Dr. Michael Chen, MD estimates 12-month recovery with ongoing PT. Future surgery is possible if conservative treatment fails.',
    damagesExpenses:
      'Medical bills to date: $18,450 (ER: $4,200; PT: $9,600; Chiropractic: $3,600; MRI: $1,050). Estimated future medical expenses: $12,000. Lost wages (8 weeks at $2,307/week): $18,456. Vehicle damage (total loss): $22,000. Out-of-pocket expenses: $850. Total economic damages: $71,756. Non-economic damages (pain and suffering, loss of enjoyment of life): $85,000. Total demand: $156,756.',
    settlementLegalInfo:
      "Defendant's insurance carrier, State Farm (Claim #SF-2024-98765), has made an initial offer of $42,000 which we rejected on January 5, 2025. Our formal demand is $156,756. No prior litigation history for this client. Statute of limitations: 2 years from date of incident (December 10, 2026). Client has authorized settlement floor of $120,000.",
  },
  {
    id: 'case-002',
    requisitionId: '000002-MariaDavis',
    caseName: 'Davis v. Northside Mall - Slip & Fall',
    clientName: 'Maria Davis',
    clientEmail: 'maria.davis@example.com',
    incidentType: 'Premises Liability',
    status: 'AWAITING_CLIENT',
    createdAt: '2025-01-05T14:30:00Z',
    updatedAt: '2026-03-17T14:30:00Z',
    dateOfBirth: '1972-11-03',
    phone: '555-0202',
    address: '456 Elm Ave, Springfield, IL 62702',
    incidentDate: '2024-12-28',
    incidentLocation: 'Northside Mall, Food Court Entrance, Springfield, IL',
    incidentDescription:
      'Client slipped on an unmarked wet floor near the food court entrance during a shopping trip.',
    injuryDescription:
      'Fractured left wrist (distal radius), bruised left knee, soft tissue injury to left shoulder',
    medicalTreatment:
      'ER visit at Springfield General, ORIF wrist surgery on January 3, 2025, physical therapy',
    currentSymptoms: 'Reduced grip strength in left hand, swelling, limited range of motion in wrist',
    clientNarrative: '',
    plaintiffBiography: '',
    liabilityDescription: '',
    injuryMedicalInfo: '',
    damagesExpenses: '',
    settlementLegalInfo: '',
  },
  {
    id: 'case-003',
    requisitionId: '000003-RobertLee',
    caseName: 'Lee v. Chicago Transit - Bus Accident',
    clientName: 'Robert Lee',
    clientEmail: 'robert.lee@example.com',
    incidentType: 'Public Transit',
    status: 'DRAFT_READY',
    createdAt: '2025-01-20T09:15:00Z',
    updatedAt: '2026-04-10T09:15:00Z',
    dateOfBirth: '1990-03-22',
    phone: '555-0303',
    address: '789 Pine Rd, Chicago, IL 60601',
    incidentDate: '2025-01-02',
    incidentLocation: 'CTA Bus Route 22, Clark St & Division St, Chicago, IL',
    incidentDescription:
      'Client was a standing passenger on a CTA bus when the driver braked abruptly without warning, causing client to fall forward.',
    injuryDescription:
      'Scalp laceration (4 sutures), right shoulder contusion (Grade II), right ankle sprain (Grade I)',
    medicalTreatment:
      'Chicago Urgent Care visit on day of incident, 4 stitches to scalp, ankle brace, orthopedic follow-up',
    currentSymptoms: 'Residual headaches, right ankle stiffness when walking long distances',
    clientNarrative:
      'I was standing on the Route 22 bus heading north on Clark Street, holding the overhead rail. Near Division Street, the bus driver slammed on the brakes suddenly without any warning. I was thrown forward and my head struck the metal handrail. I immediately felt pain and noticed bleeding from my scalp. A fellow passenger helped me to a seat and called 911.',
    plaintiffBiography:
      'Robert Lee, age 34, is a freelance graphic designer earning approximately $65,000 annually. He is single and resides in Chicago. The shoulder injury has significantly impacted his ability to use his dominant right arm for extended design work, reducing his billable hours by approximately 30% during recovery.',
    liabilityDescription:
      "The CTA bus operator (Badge #4412) braked negligently, failing to provide safe transport to passengers as required under 625 ILCS 5/11-801. Surveillance footage from inside Bus #7723 shows the driver momentarily distracted. The sudden stop was not caused by any emergency - road and traffic conditions were normal. Three witnesses provided statements supporting client's account.",
    injuryMedicalInfo:
      'Mr. Lee sustained a scalp laceration (2 cm, vertex) requiring 4 sutures at Chicago Urgent Care on January 2, 2025. Right shoulder Grade II contusion per orthopedic evaluation by Dr. Sandra Kim on January 9, 2025. Right ankle Grade I sprain confirmed by X-ray (no fracture). Expected full recovery within 4-6 months with conservative treatment. No surgical intervention anticipated.',
    damagesExpenses:
      'Medical expenses: $3,840 (Urgent Care: $640; Orthopedics: $800; X-rays: $400; PT sessions x8: $2,000). Lost freelance income (3 weeks): $3,750. Pain and suffering: $25,000. Total demand: $32,590.',
    settlementLegalInfo:
      'CTA has been served with a Notice of Claim (filed January 15, 2025). Notice of claim required within 6 months under 70 ILCS 3605/41. No prior offers received. Client authorized settlement range of $28,000–$38,000. Preparing demand letter for submission.',
  },
  {
    id: 'case-004',
    requisitionId: '000004-LindaWright',
    caseName: 'Wright v. Apex Corp - Workplace Injury',
    clientName: 'Linda Wright',
    clientEmail: 'linda.wright@example.com',
    incidentType: 'Workplace Injury',
    status: 'COMPLETED',
    createdAt: '2024-11-10T11:00:00Z',
    updatedAt: '2026-03-10T11:00:00Z',
    dateOfBirth: '1978-07-19',
    phone: '555-0404',
    address: '321 Birch Blvd, Springfield, IL 62703',
    incidentDate: '2024-10-15',
    incidentLocation: 'Apex Corp Warehouse, Loading Bay 3, Springfield, IL',
    incidentDescription:
      'Client was struck by a forklift at a blind corner due to inadequate safety protocols and lack of warning devices.',
    injuryDescription:
      'Three fractured ribs (6th, 7th, 8th), splenic contusion (non-surgical), lacerations to right leg',
    medicalTreatment:
      'Hospitalization (5 days at Springfield General ICU), rib stabilization surgery, 8 weeks of rehabilitation',
    currentSymptoms: 'Fully recovered as of February 2025',
    clientNarrative:
      'While working my regular shift at the Apex Corp warehouse on October 15, 2024, I was walking around the corner near Loading Bay 3 when I was struck by a forklift operated by a coworker. There were no warning horns sounded and no mirrors or markings at the blind corner. I was knocked to the ground and immediately felt severe pain in my ribs.',
    plaintiffBiography:
      'Linda Wright, age 46, was employed as a warehouse associate at Apex Corp for 12 years, earning $42,000 annually. She is a single mother of three children (ages 10, 14, and 17) and was the sole financial provider for her household. The injury resulted in 10 weeks of missed work and significant financial hardship.',
    liabilityDescription:
      "Apex Corp violated OSHA standard 29 CFR 1910.178(l) regarding powered industrial truck safety and 29 CFR 1910.178(g) regarding pedestrian safety zones. OSHA inspection (Inspection #1680549) confirmed violations and issued citations totaling $47,500. The forklift operator, in his recorded statement, admitted to not sounding the horn at the blind corner and not checking his path of travel.",
    injuryMedicalInfo:
      'Three fractured ribs (6th, 7th, 8th on right side, ICD-10: S22.41XA), non-surgical splenic contusion (ICD-10: S36.029A), and multiple lacerations to right leg (ICD-10: S81.819A). Rib stabilization surgery performed October 17, 2024 by Dr. David Park, MD. Rehabilitation completed December 2024. Full recovery confirmed by Dr. Park on February 3, 2025.',
    damagesExpenses:
      'Medical bills: $67,300 (ICU: $28,000; Surgery: $32,000; Rehab: $7,300). Lost wages (10 weeks): $8,077. Pain and suffering: $133,000. Total settlement: $208,377. Settled for $208,300.',
    settlementLegalInfo:
      "Case settled for $208,300 on December 15, 2024. Apex Corp's liability insurer (Travelers Insurance, Claim #TR-2024-45123) paid the full settlement. Settlement agreement executed December 12, 2024. Funds disbursed to client December 20, 2024. Case closed.",
  },
];

export const MOCK_DOCUMENTS_BY_CASE = {
  'case-001': [
    {
      id: 'doc-001',
      fileName: 'police_report_SPD_2024-12-10.pdf',
      tag: 'Police Report',
      enabled: true,
      exhibitLabel: 'Exhibit A',
      uploadedAt: '2024-12-20T10:00:00Z',
      size: 245000,
      uploadedBy: 'attorney',
      aiSummary: 'Officer report confirms defendant Robert Johnson cited for distracted driving (625 ILCS 5/12-610.2) and following too closely. Incident at Oak St & Maple Ave, Dec 10, 2024. No injuries reported at scene by defendant.',
    },
    {
      id: 'doc-002',
      fileName: 'medical_records_springfield_general_ER.pdf',
      tag: 'Medical Records',
      enabled: true,
      exhibitLabel: 'Exhibit B',
      uploadedAt: '2024-12-22T14:30:00Z',
      size: 1820000,
      uploadedBy: 'attorney',
      aiSummary: 'ER visit Dec 10, 2024. Diagnoses: cervical whiplash (S13.4XXA) and lumbar strain (S39.012A). Pain rated 8/10 on admission. Discharged same day with referral to orthopedics and physical therapy.',
    },
    {
      id: 'doc-003',
      fileName: 'vehicle_damage_photos.pdf',
      tag: 'Photos/Evidence',
      enabled: true,
      exhibitLabel: 'Exhibit C',
      uploadedAt: '2024-12-23T09:15:00Z',
      size: 3400000,
      uploadedBy: 'attorney',
      aiSummary: '12 photographs documenting rear-end damage to client\'s 2021 Honda Accord. Significant trunk and bumper deformation consistent with high-speed rear impact. Estimated repair cost visible on attached appraisal: $22,000.',
    },
    {
      id: 'doc-004',
      fileName: 'state_farm_initial_offer_letter.pdf',
      tag: 'Insurance Documents',
      enabled: false,
      exhibitLabel: null,
      uploadedAt: '2025-01-06T16:00:00Z',
      size: 180000,
      uploadedBy: 'attorney',
      aiSummary: 'State Farm initial settlement offer of $42,000 dated Jan 3, 2025. Letter disputes liability percentage and questions future medical necessity. Offer rejected by attorney Jan 5, 2025.',
    },
    {
      id: 'doc-005',
      fileName: 'cervical_mri_report_2024-12-20.pdf',
      tag: 'Medical Records',
      enabled: true,
      exhibitLabel: 'Exhibit D',
      uploadedAt: '2025-01-08T11:30:00Z',
      size: 520000,
      uploadedBy: 'attorney',
      aiSummary: 'MRI confirms C5-C6 disc herniation with moderate right foraminal narrowing. Radiologist recommends orthopedic surgical consultation. Study performed Dec 20, 2024 at Springfield Imaging Center.',
    },
  ],
  'case-002': [
    {
      id: 'doc-010',
      fileName: 'incident_report_northside_mall.pdf',
      tag: 'Police Report',
      enabled: true,
      exhibitLabel: 'Exhibit A',
      uploadedAt: '2025-01-07T10:00:00Z',
      size: 195000,
      uploadedBy: 'attorney',
      aiSummary: 'Mall incident report filed Dec 28, 2024. Wet floor near food court entrance with no warning signs posted at time of incident. CCTV footage referenced — copy not yet obtained.',
    },
  ],
  'case-003': [
    {
      id: 'doc-020',
      fileName: 'cta_incident_report_2025-01-02.pdf',
      tag: 'Police Report',
      enabled: true,
      exhibitLabel: 'Exhibit A',
      uploadedAt: '2025-01-10T09:00:00Z',
      size: 210000,
      uploadedBy: 'attorney',
      aiSummary: 'CTA internal incident report for Bus #7723, Route 22. Driver Badge #4412 cited for abrupt braking near Division St. Onboard surveillance footage preserved per CTA protocol.',
    },
    {
      id: 'doc-021',
      fileName: 'urgent_care_medical_records.pdf',
      tag: 'Medical Records',
      enabled: true,
      exhibitLabel: 'Exhibit B',
      uploadedAt: '2025-01-12T14:00:00Z',
      size: 780000,
      uploadedBy: 'attorney',
      aiSummary: 'Chicago Urgent Care visit Jan 2, 2025. Scalp laceration (2cm vertex) closed with 4 sutures. Right ankle sprain confirmed, no fracture on X-ray. Right shoulder contusion noted. Discharged same day.',
    },
    {
      id: 'doc-022',
      fileName: 'witness_statements.pdf',
      tag: 'Legal Documents',
      enabled: true,
      exhibitLabel: 'Exhibit C',
      uploadedAt: '2025-01-15T10:30:00Z',
      size: 130000,
      uploadedBy: 'attorney',
      aiSummary: 'Three signed witness statements corroborating sudden braking with no emergency cause. All witnesses confirm driver did not sound horn or give warning. Statements collected Jan 10–12, 2025.',
    },
  ],
  'case-004': [
    {
      id: 'doc-030',
      fileName: 'osha_inspection_report.pdf',
      tag: 'Legal Documents',
      enabled: true,
      exhibitLabel: 'Exhibit A',
      uploadedAt: '2024-11-20T10:00:00Z',
      size: 560000,
      uploadedBy: 'attorney',
      aiSummary: 'OSHA Inspection #1680549 confirmed violations of 29 CFR 1910.178(l) and (g). Citations totaling $47,500. Forklift operator\'s recorded statement admits failure to sound horn at blind corner.',
    },
    {
      id: 'doc-031',
      fileName: 'hospital_records_springfield_general.pdf',
      tag: 'Medical Records',
      enabled: true,
      exhibitLabel: 'Exhibit B',
      uploadedAt: '2024-11-22T11:00:00Z',
      size: 2100000,
      uploadedBy: 'attorney',
      aiSummary: '5-day ICU admission Oct 15–20, 2024. Rib stabilization surgery Oct 17 by Dr. David Park, MD. Three fractured ribs (6th, 7th, 8th right side) and non-surgical splenic contusion. Full recovery confirmed Feb 2025.',
    },
    {
      id: 'doc-032',
      fileName: 'settlement_agreement_signed.pdf',
      tag: 'Legal Documents',
      enabled: true,
      exhibitLabel: 'Exhibit C',
      uploadedAt: '2024-12-13T15:00:00Z',
      size: 320000,
      uploadedBy: 'attorney',
      aiSummary: 'Fully executed settlement agreement for $208,300. Signed Dec 12, 2024 by all parties. Travelers Insurance (Claim #TR-2024-45123). Funds disbursed to client Dec 20, 2024. Case closed.',
    },
  ],
};

export const MOCK_DRAFTS_BY_CASE = {
  'case-001': [
    {
      id: 'draft-001',
      draftName: 'Initial Demand Letter v1',
      status: 'DRAFT',
      demandAmount: 156756,
      createdAt: '2025-01-10T11:00:00Z',
      updatedAt: '2025-01-15T09:30:00Z',
      filePath: null,
      content: `<h1>DEMAND FOR SETTLEMENT</h1>
<p><strong>Via Certified Mail – Return Receipt Requested</strong></p>
<p>January 10, 2025</p>
<p>Claims Department<br>State Farm Insurance<br>Re: Claim #SF-2024-98765<br>Your Insured: Robert Johnson<br>Date of Loss: December 10, 2024</p>

<p>Dear Claims Adjuster,</p>

<p>This letter constitutes a formal demand for settlement on behalf of our client, <strong>John Smith</strong>, arising from injuries sustained in a motor vehicle accident on <strong>December 10, 2024</strong>, at the intersection of Oak Street and Maple Avenue, Springfield, Illinois.</p>

<h2>I. LIABILITY</h2>
<p>As established in the Springfield Police Department report (Exhibit A), your insured, Robert Johnson, operated his vehicle negligently by failing to maintain proper lookout and driving while distracted by a mobile device. Mr. Johnson was cited for following too closely (625 ILCS 5/11-710) and distracted driving (625 ILCS 5/12-610.2). This conduct constitutes clear negligence, and liability is not in dispute.</p>

<h2>II. INJURIES AND MEDICAL TREATMENT</h2>
<p>As a direct and proximate result of the collision, Mr. Smith sustained significant injuries including cervical whiplash (ICD-10: S13.4XXA) and lumbar strain (ICD-10: S39.012A). MRI imaging revealed a C5-C6 disc herniation. Mr. Smith has undergone extensive medical treatment including emergency care, 24 physical therapy sessions, and 12 chiropractic adjustments. His treating physician estimates a 12-month recovery period.</p>

<h2>III. DAMAGES</h2>
<ul>
  <li>Medical Expenses to Date: <strong>$18,450</strong></li>
  <li>Future Medical Expenses (estimated): <strong>$12,000</strong></li>
  <li>Lost Wages (8 weeks): <strong>$18,456</strong></li>
  <li>Vehicle Damage: <strong>$22,000</strong></li>
  <li>Out-of-Pocket Expenses: <strong>$850</strong></li>
  <li>Pain and Suffering / Loss of Enjoyment of Life: <strong>$85,000</strong></li>
</ul>
<p><strong>Total Demand: $156,756</strong></p>

<h2>IV. DEMAND</h2>
<p>Based on the foregoing, we hereby demand the sum of <strong>$156,756.00</strong> in full and final settlement of all claims arising from this incident. This offer will remain open for <strong>30 days</strong> from the date of this letter. If we do not receive a satisfactory response within this time, we will have no alternative but to initiate litigation.</p>

<p>Please direct all communications to our office at your earliest convenience.</p>

<p>Sincerely,</p>
<p><strong>Sarah Mitchell, Esq.</strong><br>Smith &amp; Associates Law Firm<br>100 Justice Blvd, Suite 500<br>Springfield, IL 62701<br>(217) 555-1000</p>`,
    },
  ],
  'case-003': [
    {
      id: 'draft-003',
      draftName: 'CTA Demand Letter - AI Generated',
      status: 'DRAFT',
      demandAmount: 32590,
      createdAt: '2025-01-28T14:00:00Z',
      updatedAt: '2025-01-28T14:00:00Z',
      filePath: null,
      content: `<h1>DEMAND FOR SETTLEMENT</h1>
<p>January 28, 2025</p>
<p>Legal Department<br>Chicago Transit Authority<br>Re: Incident on CTA Bus Route 22<br>Date of Loss: January 2, 2025</p>

<p>Dear CTA Legal Department,</p>

<p>This letter serves as formal notice of a claim on behalf of <strong>Robert Lee</strong> for injuries sustained aboard CTA Bus #7723 on January 2, 2025.</p>

<h2>I. LIABILITY</h2>
<p>The CTA bus operator (Badge #4412) braked abruptly and negligently, causing Mr. Lee to fall and sustain injuries. This constitutes a breach of CTA's duty to provide safe transport to its passengers under 625 ILCS 5/11-801.</p>

<h2>II. DAMAGES</h2>
<ul>
  <li>Medical Expenses: <strong>$3,840</strong></li>
  <li>Lost Income (3 weeks): <strong>$3,750</strong></li>
  <li>Pain and Suffering: <strong>$25,000</strong></li>
</ul>
<p><strong>Total Demand: $32,590</strong></p>

<p>Please respond within 30 days of receipt.</p>
<p>Sincerely,<br><strong>Sarah Mitchell, Esq.</strong></p>`,
    },
  ],
  'case-002': [],
  'case-004': [],
};

export const MOCK_NOTIFICATIONS = [
  {
    id: 'notif-001',
    title: 'Client Intake Submitted',
    message: 'John Smith has completed the intake form for case 000001-JohnSmith.',
    caseId: 'case-001',
    caseName: 'Smith v. Johnson - Auto Accident',
    createdAt: '2025-01-08T10:30:00Z',
    read: false,
  },
  {
    id: 'notif-002',
    title: 'Document Uploaded by Client',
    message: 'New document uploaded to Lee v. Chicago Transit: medical_bill_urgent_care.pdf',
    caseId: 'case-003',
    caseName: 'Lee v. Chicago Transit - Bus Accident',
    createdAt: '2025-01-22T15:00:00Z',
    read: false,
  },
];

export const MOCK_COMMUNICATIONS_BY_CASE = {
  'case-001': [
    {
      id: 'comm-001',
      type: 'EMAIL_SENT',
      direction: 'OUTBOUND',
      content:
        'Dear Mr. Smith, We have received your intake form and will begin processing your case. Please gather any additional medical records from your treating physicians and send them to our office at your earliest convenience.',
      recipientName: 'John Smith',
      recipientEmail: 'john.smith@example.com',
      createdAt: '2025-01-08T11:00:00Z',
    },
    {
      id: 'comm-002',
      type: 'INTAKE_FORM_SUBMITTED',
      direction: 'INBOUND',
      content: 'Client completed intake form.',
      recipientName: 'John Smith',
      recipientEmail: 'john.smith@example.com',
      createdAt: '2025-01-08T09:30:00Z',
    },
  ],
  'case-002': [],
  'case-003': [
    {
      id: 'comm-010',
      type: 'EMAIL_SENT',
      direction: 'OUTBOUND',
      content:
        'Dear Mr. Lee, Thank you for contacting our office regarding your injury on the CTA bus. We have sent you an intake form to complete. Please fill it out at your earliest convenience.',
      recipientName: 'Robert Lee',
      recipientEmail: 'robert.lee@example.com',
      createdAt: '2025-01-21T09:00:00Z',
    },
  ],
  'case-004': [],
};

// Counter for new cases created during mock session
let mockCaseCounter = 5;

export function createMockCase(formData) {
  const id = `case-new-${Date.now()}`;
  const seq = String(mockCaseCounter).padStart(6, '0');
  const clientSlug = (formData.clientName || 'NewClient').replace(/\s+/g, '');
  const requisitionId = `${seq}-${clientSlug}`;
  mockCaseCounter++;

  const newCase = {
    id,
    requisitionId,
    caseName: formData.caseName || 'New Case',
    clientName: formData.clientName || '',
    clientEmail: formData.clientEmail || '',
    incidentType: 'Motor Vehicle',
    status: 'AWAITING_CLIENT',
    createdAt: new Date().toISOString(),
    dateOfBirth: '',
    phone: '',
    address: '',
    incidentDate: '',
    incidentLocation: '',
    incidentDescription: '',
    injuryDescription: '',
    medicalTreatment: '',
    currentSymptoms: '',
    clientNarrative: '',
    plaintiffBiography: '',
    liabilityDescription: '',
    injuryMedicalInfo: '',
    damagesExpenses: '',
    settlementLegalInfo: '',
  };

  MOCK_CASES.push(newCase);
  MOCK_DOCUMENTS_BY_CASE[id] = [];
  MOCK_DRAFTS_BY_CASE[id] = [];
  MOCK_COMMUNICATIONS_BY_CASE[id] = [];

  return newCase;
}
