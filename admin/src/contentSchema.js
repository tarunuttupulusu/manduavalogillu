// Describes every editable part of the website. Each section maps to a key in shared/defaultContent.json.
// Group `path` points inside the section object (null = section root).
// Field types: text, textarea, image, number, toggle, strings (list of text), items (list of objects).

const link = [
  { key: 'name', label: 'Text', type: 'text' },
  { key: 'path', label: 'Link', type: 'text', hint: 'e.g. /shop?category=sofas or /about' }
];
const sectionHead = [
  { key: 'eyebrow', label: 'Small heading', type: 'text' },
  { key: 'title', label: 'Title', type: 'text' },
  { key: 'subtitle', label: 'Subtitle', type: 'textarea' }
];
const paragraphsHint = 'Wrap words in *stars* for italics or **double stars** for bold.';

export const CONTENT_SECTIONS = [
  {
    id: 'site',
    label: 'Business & Contact Info',
    description: 'Brand, phone, WhatsApp, email and social links used across the whole website.',
    preview: '/contact',
    groups: [
      {
        label: 'Brand',
        path: null,
        fields: [
          { key: 'brandName', label: 'Brand name', type: 'text' },
          { key: 'brandTagline', label: 'Tagline under the logo', type: 'text' },
          { key: 'logo', label: 'Logo', type: 'image' }
        ]
      },
      {
        label: 'Contact',
        path: null,
        fields: [
          { key: 'phone', label: 'Phone number (as shown)', type: 'text' },
          { key: 'phone2', label: 'Second phone number (optional)', type: 'text' },
          { key: 'email', label: 'Email', type: 'text' },
          { key: 'whatsappNumber', label: 'WhatsApp number', type: 'text', hint: 'Country code + number, digits only, e.g. 919100047081' },
          { key: 'whatsappMessage', label: 'WhatsApp pre-filled message', type: 'textarea' },
          { key: 'mapsUrl', label: 'Google Maps link', type: 'text' },
          { key: 'mapEmbedQuery', label: 'Map search text (contact page map)', type: 'text' }
        ]
      },
      {
        label: 'Social media',
        path: null,
        fields: [
          { key: 'instagramHandle', label: 'Instagram handle', type: 'text' },
          { key: 'instagramFollowers', label: 'Instagram follower count', type: 'text' },
          { key: 'instagramUrl', label: 'Instagram URL', type: 'text' },
          { key: 'facebookUrl', label: 'Facebook URL', type: 'text' },
          { key: 'pinterestUrl', label: 'Pinterest URL', type: 'text' },
          { key: 'youtubeUrl', label: 'YouTube URL', type: 'text' }
        ]
      }
    ]
  },
  {
    id: 'announcement',
    label: 'Announcement Bar',
    description: 'The strip at the very top of every page.',
    preview: '/',
    groups: [
      {
        label: 'Announcement',
        path: null,
        fields: [
          { key: 'enabled', label: 'Show the announcement bar', type: 'toggle' },
          { key: 'text', label: 'Text', type: 'text' },
          { key: 'highlight', label: 'Highlighted code / word', type: 'text' },
          { key: 'suffix', label: 'Text after the highlight', type: 'text' }
        ]
      }
    ]
  },
  {
    id: 'home',
    label: 'Home Page',
    description: 'Hero banner, category tiles, featured products, story, testimonials, Watch & Buy reels and newsletter.',
    preview: '/',
    groups: [
      {
        label: 'Hero banner',
        path: 'hero',
        fields: [
          { key: 'image', label: 'Banner image', type: 'image' },
          { key: 'alt', label: 'Image description (for SEO / screen readers)', type: 'text' },
          { key: 'link', label: 'Banner click goes to', type: 'text' }
        ]
      },
      {
        label: 'Category tiles',
        path: 'categories',
        fields: [
          ...sectionHead,
          {
            key: 'items', label: 'Tiles', type: 'items', itemTitle: 'name',
            fields: [
              { key: 'name', label: 'Title', type: 'text' },
              { key: 'label', label: 'Small label', type: 'text' },
              { key: 'slug', label: 'Shop category', type: 'text', hint: 'Opens /shop?category=…' },
              { key: 'image', label: 'Image', type: 'image' }
            ]
          }
        ]
      },
      {
        label: 'Featured products',
        path: 'featured',
        fields: [
          ...sectionHead,
          { key: 'count', label: 'How many featured products to show', type: 'number', hint: 'Mark products as Featured on the Products page' },
          { key: 'buttonText', label: 'Button text', type: 'text' }
        ]
      },
      {
        label: 'Story banner',
        path: 'story',
        fields: [
          { key: 'image', label: 'Image', type: 'image' },
          { key: 'eyebrow', label: 'Small heading', type: 'text' },
          { key: 'title', label: 'Title', type: 'text' },
          { key: 'paragraphs', label: 'Paragraphs', type: 'strings', multiline: true, hint: paragraphsHint },
          { key: 'primaryButton', label: 'First button text', type: 'text' },
          { key: 'secondaryButton', label: 'Second button text', type: 'text' }
        ]
      },
      {
        label: 'Testimonials',
        path: 'testimonials',
        fields: [
          ...sectionHead,
          {
            key: 'items', label: 'Testimonials', type: 'items', itemTitle: 'name',
            fields: [
              { key: 'name', label: 'Customer name', type: 'text' },
              { key: 'location', label: 'Location', type: 'text' },
              { key: 'text', label: 'Quote', type: 'textarea' },
              { key: 'item', label: 'What they bought', type: 'text' },
              { key: 'stars', label: 'Stars (1–5)', type: 'number' },
              { key: 'image', label: 'Photo of the piece (back of the card)', type: 'image' },
              { key: 'link', label: 'Card links to', type: 'text', hint: 'e.g. /shop?category=almirah' },
              { key: 'avatar', label: 'Customer photo (optional — initials are shown otherwise)', type: 'image' }
            ]
          }
        ]
      },
      {
        label: 'Watch & Buy reels',
        path: 'reels',
        fields: [
          { key: 'title', label: 'Heading', type: 'text' },
          { key: 'subtitle', label: 'Subtitle', type: 'text', hint: 'The reels show your Featured products. Add a "Reel video URL" to a product to play a video instead of its photo.' }
        ]
      },
      {
        label: 'Newsletter',
        path: 'newsletter',
        fields: [
          { key: 'title', label: 'Title', type: 'text' },
          { key: 'text', label: 'Text', type: 'textarea' },
          { key: 'successText', label: 'Message after subscribing', type: 'text' }
        ]
      }
    ]
  },
  {
    id: 'about',
    label: 'About Page',
    description: 'Heritage story, numbers strip and showroom section.',
    preview: '/about',
    groups: [
      {
        label: 'Page header',
        path: 'header',
        fields: [
          { key: 'eyebrow', label: 'Small heading', type: 'text' },
          { key: 'title', label: 'Title', type: 'text' },
          { key: 'text', label: 'Intro text', type: 'textarea' }
        ]
      },
      {
        label: 'Heritage story',
        path: 'story',
        fields: [
          { key: 'eyebrow', label: 'Small heading', type: 'text' },
          { key: 'title', label: 'Title', type: 'text' },
          { key: 'image', label: 'Image', type: 'image' },
          { key: 'paragraphs', label: 'Paragraphs', type: 'strings', multiline: true, hint: paragraphsHint },
          { key: 'highlights', label: 'Check-mark highlights', type: 'strings' }
        ]
      },
      {
        label: 'Numbers strip',
        path: null,
        fields: [
          {
            key: 'stats', label: 'Numbers', type: 'items', itemTitle: 'label',
            fields: [
              { key: 'value', label: 'Number', type: 'text' },
              { key: 'label', label: 'Label', type: 'text' }
            ]
          }
        ]
      },
      {
        label: 'Showroom section',
        path: 'showroom',
        fields: [
          { key: 'eyebrow', label: 'Small heading', type: 'text' },
          { key: 'title', label: 'Title', type: 'text' },
          { key: 'image', label: 'Image', type: 'image' },
          { key: 'paragraphs', label: 'Paragraphs', type: 'strings', multiline: true, hint: paragraphsHint },
          { key: 'primaryButton', label: 'Booking button text', type: 'text' },
          { key: 'secondaryButton', label: 'Location button text', type: 'text' }
        ]
      }
    ]
  },
  {
    id: 'contact',
    label: 'Contact Page',
    description: 'Header, inquiry form wording, address and opening hours.',
    preview: '/contact',
    groups: [
      {
        label: 'Page header',
        path: 'header',
        fields: [
          { key: 'eyebrow', label: 'Small heading', type: 'text' },
          { key: 'title', label: 'Title', type: 'text' },
          { key: 'text', label: 'Intro text', type: 'textarea' }
        ]
      },
      {
        label: 'Inquiry form',
        path: 'form',
        fields: [
          { key: 'title', label: 'Form title', type: 'text' },
          { key: 'text', label: 'Form intro', type: 'textarea' },
          { key: 'subjects', label: 'Subject options', type: 'strings' },
          { key: 'successText', label: 'Message after sending', type: 'text' }
        ]
      },
      {
        label: 'Showroom details',
        path: 'showroom',
        fields: [
          { key: 'title', label: 'Box title', type: 'text' },
          { key: 'name', label: 'Business name', type: 'text' },
          { key: 'addressLines', label: 'Address lines', type: 'strings' },
          { key: 'hours', label: 'Opening hours', type: 'strings' }
        ]
      }
    ]
  },
  {
    id: 'footer',
    label: 'Footer',
    description: 'Footer links, store address, artwork and copyright line.',
    preview: '/',
    groups: [
      {
        label: 'Newsletter strip',
        path: null,
        fields: [
          { key: 'newsletterDisclaimer', label: 'Small print under the email box', type: 'textarea' },
          { key: 'newsletterSuccess', label: 'Message after joining', type: 'text' }
        ]
      },
      {
        label: 'Links',
        path: null,
        fields: [
          { key: 'artImage', label: 'Footer artwork', type: 'image' },
          { key: 'linksColumn1', label: 'Links column 1', type: 'items', itemTitle: 'name', fields: link },
          { key: 'linksColumn2', label: 'Links column 2', type: 'items', itemTitle: 'name', fields: link }
        ]
      },
      {
        label: 'Store & copyright',
        path: null,
        fields: [
          { key: 'storeHeading', label: 'Store heading', type: 'text' },
          { key: 'addressLines', label: 'Address lines', type: 'strings' },
          { key: 'copyright', label: 'Copyright text', type: 'text' },
          { key: 'tagline', label: 'Bottom-bar tagline', type: 'text' }
        ]
      }
    ]
  },
  {
    id: 'navigation',
    label: 'Menus',
    description: 'Category and material lists in the mobile menu.',
    preview: '/',
    groups: [
      {
        label: 'Category menu',
        path: null,
        fields: [
          {
            key: 'categoryMenu', label: 'Categories', type: 'items', itemTitle: 'name',
            fields: [...link, { key: 'badge', label: 'Badge (optional)', type: 'text' }, { key: 'image', label: 'Image', type: 'image' }]
          }
        ]
      },
      {
        label: 'Materials menu',
        path: null,
        fields: [
          {
            key: 'materialMenu', label: 'Materials', type: 'items', itemTitle: 'name',
            fields: [...link, { key: 'image', label: 'Image', type: 'image' }]
          }
        ]
      }
    ]
  },
  {
    id: 'policies',
    label: 'Policy Pages',
    description: 'Shipping, returns, refund, terms and privacy pages (linked in the footer at /policies/<page-id>). Please have the wording checked before going live.',
    preview: '/policies/shipping',
    groups: [
      {
        label: 'Pages',
        path: null,
        fields: [
          { key: 'lastUpdated', label: '"Last updated" date', type: 'text' },
          {
            key: 'pages', label: 'Pages', type: 'items', itemTitle: 'title',
            fields: [
              { key: 'title', label: 'Page title', type: 'text' },
              { key: 'slug', label: 'Page id in the link', type: 'text', hint: 'Lowercase, no spaces. e.g. shipping → /policies/shipping' },
              {
                key: 'sections', label: 'Sections', type: 'items', itemTitle: 'heading',
                fields: [
                  { key: 'heading', label: 'Heading', type: 'text' },
                  { key: 'body', label: 'Text', type: 'textarea', hint: 'Leave an empty line between paragraphs. ' + paragraphsHint }
                ]
              }
            ]
          }
        ]
      }
    ]
  }
];
