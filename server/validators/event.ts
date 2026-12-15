import { z } from 'zod'

// ===== Event Core =====
export const eventTypeSchema = z.enum(['conference', 'workshop', 'webinar', 'seminar', 'symposium'])
export const eventStatusSchema = z.enum([
  'draft',
  'published',
  'registration_open',
  'registration_closed',
  'ongoing',
  'completed',
  'cancelled',
])

export const createEventSchema = z.object({
  title: z.string().min(1).max(200),
  slug: z
    .string()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9-]+$/),
  type: eventTypeSchema,
  status: eventStatusSchema.default('draft'),
  startDate: z.string().datetime(),
  endDate: z.string().datetime().optional().nullable(),
  location: z.string().min(1).max(300),
  capacity: z.number().int().positive().optional().nullable(),
  description: z.string().max(5000).optional().nullable(),
  bannerUrl: z.string().url().optional().nullable(),
  membersOnly: z.boolean().default(false),
  collectsSubmissions: z.boolean().default(false),
  theme: z.string().min(2).max(200),
  subthemes: z.array(z.string().min(1).max(200)).min(0).max(10).optional().nullable(),
  submissionGuidelines: z.string().max(5000).optional().nullable(),
  submissionDates: z
    .array(
      z.object({
        label: z.string().min(2).max(100),
        date: z.string().optional().nullable(),
        startDate: z.string().optional().nullable(),
        endDate: z.string().optional().nullable(),
      })
    )
    .max(10)
    .optional()
    .nullable(),
})

export const updateEventSchema = createEventSchema.partial().omit({ slug: true })

// ===== Event Tickets =====
// ===== Ticket Categories =====
export const createTicketCategorySchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional().nullable(),
  displayOrder: z.number().int().min(0).default(0),
})

export const createEventTicketSchema = z.object({
  categoryId: z.string().optional().nullable(),
  name: z.string().min(1).max(100),
  price: z.number().int().min(0), // kobo
  quantity: z.number().int().min(0),
  displayOrder: z.number().int().min(0).default(0),
  salesStart: z.string().datetime().optional().nullable(),
  salesEnd: z.string().datetime().optional().nullable(),
  description: z.string().max(1000).optional().nullable(),
  isPublic: z.boolean().default(true),
})

// ===== Event Sponsors =====
export const createEventSponsorSchema = z.object({
  name: z.string().min(1).max(150),
  tier: z.string().optional().nullable(),
  logoUrl: z.string().url().min(1),
  website: z.string().url().optional().nullable(),
})

// ===== Event Speakers =====
export const createEventSpeakerSchema = z.object({
  name: z.string().min(1).max(150),
  title: z.string().max(100).optional().nullable(),
  org: z.string().max(150).optional().nullable(),
  photoUrl: z.string().url().optional().nullable(),
  bio: z.string().max(2000).optional().nullable(),
})

export const updateEventSpeakerSchema = createEventSpeakerSchema.partial()

// ===== Event Committee =====
export const createEventCommitteeMemberSchema = z.object({
  name: z.string().min(1).max(150),
  role: z.string().max(100).optional().nullable(),
  email: z
    .preprocess(val => (val === '' ? undefined : val), z.string().email().optional().nullable())
    .optional(),
  phone: z.string().max(50).optional().nullable(),
  photoUrl: z
    .preprocess(val => (val === '' ? undefined : val), z.string().url().optional().nullable())
    .optional(),
})

// ===== Event Media =====
export const createEventMediaSchema = z.object({
  url: z.string().url().min(1),
  caption: z.string().max(500).optional().nullable(),
  type: z.enum(['image', 'video', 'document']).optional().nullable(),
  fileName: z.string().max(255).optional().nullable(),
  fileSize: z.number().int().positive().optional().nullable(),
  mimeType: z.string().max(100).optional().nullable(),
})

// ===== Event Registrations =====
export const registrationCategorySchema = z.enum([
  'Member',
  'Non-Member',
  'Student',
  'Speaker',
  'Sponsor',
])
export const paymentStatusSchema = z.enum(['Pending', 'Paid', 'Cancelled', 'Refunded'])

export const createEventRegistrationSchema = z.object({
  attendeeName: z.string().min(1).max(150),
  attendeeEmail: z.string().email(),
  attendeePhone: z.string().max(50).optional().nullable(),
  attendeeOrg: z.string().max(200).optional().nullable(),
  category: registrationCategorySchema.optional().nullable(),
  ticketId: z.string().optional().nullable(),
  quantity: z.number().int().positive().default(1),
})

// ===== Abstract Submissions =====
export const submissionCategorySchema = z.enum(['oral', 'poster', 'workshop'])
export const submissionStatusSchema = z.enum([
  'pending',
  'under_review',
  'accepted',
  'rejected',
  'revision_required',
])

export const createAbstractSubmissionSchema = z.object({
  title: z.string().min(1).max(300),
  abstract: z.string().min(1).max(5000),
  authors: z.array(z.string().min(1)).min(1),
  correspondingAuthor: z.object({
    name: z.string().min(1),
    email: z.string().email(),
    affiliation: z.string().min(1),
    phone: z.string().optional().nullable(),
  }),
  keywords: z.array(z.string()).min(3).max(5),
  category: submissionCategorySchema,
  subtheme: z.string().max(200).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
})

export const updateSubmissionSchema = z.object({
  title: z.string().min(1).max(300).optional(),
  abstract: z.string().min(1).max(5000).optional(),
  authors: z.array(z.string().min(1)).min(1).optional(),
  correspondingAuthor: z
    .object({
      name: z.string().min(1).optional().nullable(),
      email: z.string().email().optional().nullable(),
      affiliation: z.string().min(1).optional().nullable(),
      phone: z.string().optional().nullable(),
    })
    .optional()
    .nullable(),
  keywords: z.array(z.string()).min(3).max(5).optional().nullable(),
  category: submissionCategorySchema.optional().nullable(),
  subtheme: z.string().max(200).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
  status: submissionStatusSchema.optional().nullable(),
  reviewerComments: z.string().optional().nullable(),
})
export const eventListQuerySchema = z.object({
  q: z.string().optional(),
  type: eventTypeSchema.optional(),
  status: eventStatusSchema.optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  upcoming: z
    .union([z.boolean(), z.string()])
    .transform(val => {
      if (typeof val === 'boolean') return val
      if (typeof val === 'string') {
        return val.toLowerCase() === 'true' || val === '1'
      }
      return undefined
    })
    .optional(),
  sort: z.string().default('-startDate'), // e.g., 'title', '-title', 'startDate', '-startDate', 'createdAt', '-createdAt'
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
})

// Registrations list query (admin)
export const registrationListQuerySchema = z.object({
  q: z.string().optional(),
  eventId: z.string().optional(),
  category: z.enum(['Member', 'Non-Member', 'Student', 'Speaker', 'Sponsor']).optional(),
  paymentStatus: z.enum(['Pending', 'Paid', 'Cancelled', 'Refunded']).optional(),
  sort: z.string().default('-registeredAt'), // 'attendeeName' | '-attendeeName' | 'registeredAt' | '-registeredAt'
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
})

// Submissions list query (admin)
export const submissionListQuerySchema = z.object({
  q: z.string().optional(),
  status: z
    .enum(['pending', 'under_review', 'accepted', 'rejected', 'revision_required'])
    .optional(),
  category: z.enum(['oral', 'poster', 'workshop']).optional(),
  eventId: z.string().optional(),
  sort: z.string().default('-submissionDate'), // 'title' | '-title' | 'submissionDate' | '-submissionDate'
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
})

// ===== Types =====
export type CreateEventRequest = z.infer<typeof createEventSchema>
export type CreateTicketCategoryRequest = z.infer<typeof createTicketCategorySchema>
export type CreateEventTicketRequest = z.infer<typeof createEventTicketSchema>
export type CreateEventRegistrationRequest = z.infer<typeof createEventRegistrationSchema>
export type CreateAbstractSubmissionRequest = z.infer<typeof createAbstractSubmissionSchema>
export type UpdateSubmissionRequest = z.infer<typeof updateSubmissionSchema>
export type CreateEventSpeakerRequest = z.infer<typeof createEventSpeakerSchema>
export type UpdateEventSpeakerRequest = z.infer<typeof updateEventSpeakerSchema>
