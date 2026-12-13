export type CheckerPath = 'rewire' | 'eicr' | 'ev' | 'fire-security' | 'industrial';

export interface CheckerResult {
  id: CheckerPath;
  label: string;
  serviceSlug: string;
  compliance: string[];
  certification: string[];
  checklist: string[];
}

export const CHECKER_RESULTS: CheckerResult[] = [
  {
    id: 'rewire',
    label: 'Home rewire or upgrade',
    serviceSlug: '/rewiring',
    compliance: [
      'New electrical work and alterations are carried out to BS 7671, the 18th Edition wiring regulations.',
      'In England and Wales, certain domestic jobs are notifiable under Part P of the Building Regulations. Notifiable work is notified through our NAPIT registration (No. 2873, Part P full scope).',
      'A consumer unit change should leave the circuits it serves with suitable RCD or RCBO protection.',
    ],
    certification: [
      'Electrical Installation Certificate for a rewire or for new circuits.',
      'Minor Electrical Installation Works Certificate for a smaller alteration.',
      'Building Regulations notification, through NAPIT, where the work is notifiable.',
    ],
    checklist: [
      'Age of the property, and whether anyone will be living there during the work.',
      'A photograph of the consumer unit. Leave the cover on unless you can remove it safely.',
      'Floors, plus any garage, outbuilding, or electric shower.',
      'Known faults: tripping, flickering, heat marks, or a report that has already failed.',
      'Access, parking, and whether the supply is single phase.',
    ],
  },
  {
    id: 'eicr',
    label: 'Landlord EICR',
    serviceSlug: '/eicr',
    compliance: [
      'An Electrical Installation Condition Report describes an existing installation. It is not the certificate for new work.',
      'For private rented homes in England, the Electrical Safety Standards in the Private Rented Sector (England) Regulations 2020 generally require inspection at intervals of no more than five years, or sooner if the last report says so. A copy goes to the tenants. Wales has its own rules, so the interval is confirmed for the property.',
      'Observations are coded. C1, C2 and FI items need action. Remedial work is quoted separately. A satisfactory result is not promised before the test.',
    ],
    certification: [
      'The EICR itself, satisfactory or unsatisfactory.',
      'Where remedial work is done, an Electrical Installation Certificate or a Minor Works Certificate for that work.',
      'Building Regulations notification if the remedial work is notifiable.',
    ],
    checklist: [
      'Full address and postcode, and whether the property is occupied.',
      'The date and result of the last EICR, if you have it.',
      'How many units, if you are booking more than one.',
      'Access arrangements and a tenant contact where there is a tenant.',
      'Photographs of the consumer unit and the meter, taken safely.',
    ],
  },
  {
    id: 'ev',
    label: 'EV charger',
    serviceSlug: '/ev-charge-points',
    compliance: [
      'Barry J Fogg Electrical Services is an OLEV approved installer. The charge point still has to suit the supply, the earthing and the parking position. Approval does not skip the survey.',
      'The new circuit is installed to BS 7671. Protection has to match the unit, including DC fault protection either in the charge point or at the board.',
      'The distribution network operator is notified. Some supplies need permission before they are energised. That is confirmed at survey. Grant values are not quoted here, because schemes change and not every home qualifies.',
    ],
    certification: [
      'Electrical Installation Certificate for the charge-point circuit.',
      'Building Regulations notification through NAPIT where the work is notifiable.',
      'DNO notification, and the manufacturer’s commissioning record for the unit that is installed.',
      'OLEV or OZEV paperwork only if a grant scheme applies to that installation at the time.',
    ],
    checklist: [
      'Off-street parking, and whether a cable would have to cross a public pavement.',
      'A photograph of the consumer unit, and of the main fuse rating if you can read it safely.',
      'Single phase or three phase, if you know it.',
      'Where you want the unit, and a rough distance from the consumer unit.',
      'Whether the property already has solar PV or a high-load appliance such as an electric shower.',
    ],
  },
  {
    id: 'fire-security',
    label: 'Commercial fire or security',
    serviceSlug: '/security-systems',
    compliance: [
      'Fire detection is normally specified with reference to BS 5839, and emergency lighting with reference to BS 5266. The category depends on the building and on the fire risk assessment, which belongs to the client.',
      'Intruder alarms, CCTV, access control and door entry are specified to the premises, any insurer requirement, and how the site is staffed.',
      'Certificates and a handover are issued for the systems installed. A monitoring-centre approval is not claimed unless it has been confirmed for that job.',
    ],
    certification: [
      'Design, installation and commissioning certificates for fire detection or emergency lighting, with as-fitted notes and a log book.',
      'A zone chart where the fire system is zoned.',
      'For security: an installation certificate, a device schedule, and a user handover. Monitoring, if it is required, is with a receiving centre the client chooses.',
    ],
    checklist: [
      'Type of premises, number of floors, and a rough floor area.',
      'Whether a fire risk assessment already names a category of system.',
      'What fire, intruder, CCTV or door-entry equipment is already there.',
      'Any standard named by an insurer or a landlord.',
      'Out-of-hours access, and whether the site needs remote monitoring.',
    ],
  },
  {
    id: 'industrial',
    label: 'Industrial power',
    serviceSlug: '/industrial-power',
    compliance: [
      'Industrial power and line installation is designed to the load, the supply and BS 7671, and to the client’s specification and site rules.',
      'Isolation, containment and inspection come before a circuit is energised. Shutdown windows are agreed before any work that stops production.',
      'A day rate is not published. The quotation follows drawings or a site survey.',
    ],
    certification: [
      'Electrical Installation Certificate, with the inspection and test results for the work installed.',
      'As-fitted information where that is part of the commission.',
      'Isolation and permit paperwork the site requires, completed with the site supervisor.',
    ],
    checklist: [
      'Supply type and voltage, and a load schedule if you have one.',
      'Drawings, or a marked photograph of the distribution board or plant room.',
      'The shutdown windows you can offer.',
      'Site induction, permits and PPE rules.',
      'Whether the work is a new line, a replacement, or a temporary supply.',
    ],
  },
];

export function getCheckerResult(id: string): CheckerResult | null {
  return CHECKER_RESULTS.find((item) => item.id === id) ?? null;
}
