import data from './design-data.json';

/*
  Every word on the site, in both languages. English is the Figma text (design-data.json), word for word.
  A page gets only its own language: app/root.tsx picks it and app/lang.tsx hands it to the components.
  Arabic keeps the company names in English, as on Connected Flow.
*/
export type Lang = 'en' | 'ar';
type Pair = [title: string, body: string];
const about = (start: string) => data.about.find(t => t.text.startsWith(start))!.text;
const [careersHead, ...careersText] = data.careers.find(t => t.text.startsWith("Don't Just"))!.text.split('\n\n');

const en = {
  meta: {title: 'Connected Ventures | Connections that empower', description: 'Connecting the pieces of success.'},
  titles: {about: 'About', subsidiaries: 'Subsidiaries', services: 'Services', 'why-us': 'Why Us', careers: 'Careers', contact: 'Contact'} as Record<string, string>,
  nav: {home: 'Home', about: 'About', subsidiaries: 'Subsidiaries', services: 'SERVICES', 'why-us': 'Why Us', careers: 'Careers', contact: 'Connect'},
  header: {home: 'Connected Ventures home', open: 'Open menu', close: 'Close menu'},
  hero: {
    // the pieces of the headline: words, each cut into chunks
    words: [['CON', 'NEC', 'TIONS'], ['TH', 'AT'], ['EM', 'POW', 'ER.']],
    label: 'CONNECTIONS THAT EMPOWER.', line: 'CONNECTING THE PIECES OF SUCCESS!', start: 'Get Started', cue: 'Scroll to assemble',
  },
  about: {
    section: 'About, mission and vision', print: 'CONNECTIONS THAT EMPOWER',
    about: ['About', about('As the business')] as Pair,
    mission: ['Mission', about('To bring together')] as Pair,
    vision: ['Vision', about('To make successful')] as Pair,
  },
  subsidiaries: {
    title: 'Subsidiaries', visit: 'Visit site',
    lines: {
      Capital: 'Funding Access & Financial Solutions',
      Conversions: 'Customer Acquisition & Conversion',
      Identity: 'Brand Strategy & Communication',
      Flow: 'Business Automation & Integration',
      Potential: 'Organisational Learning & Capability Advancement',
      Systems: 'Technology & Digital Innovation',
      Knowledge: 'Personal Learning & Professional Growth',
      Ventures: 'Business Building & Development',
    },
  },
  services: {
    title: 'Services',
    items: [
      ['Business Planning', 'Turning business ideas into structured, actionable plans.'],
      ['Governance & Process Engineering', 'Establishing business structures, processes, and operational frameworks.'],
      ['Done-For-You E-commerce', 'Building and managing e-commerce businesses.'],
      ['Recruitment & Hiring', 'Connecting businesses with the people and capabilities they need.'],
      ['Financial Solutions', 'Helping entrepreneurs and businesses access relevant business modelling & bookkeeping services.'],
    ] as Pair[],
    ask: 'Who do we empower, you ask?',
    answers: [
      ['Aspiring Entrepreneurs', 'For individuals ready to turn an ambition or business idea into a viable business.'],
      ['Aspiring Business Owners', 'For individuals seeking business ownership through structured opportunities and practical support.'],
      ['Existing Business Owners', 'For business owners looking to strengthen their foundations, improve operations, and pursue sustainable growth.'],
    ] as Pair[],
  },
  why: {
    title: 'Why us?',
    reasons: [
      ['An Integrated Perspective', 'We understand how the different elements of a business depend on one another.'],
      ['Strategy Meets Execution', 'We connect business planning with practical implementation.'],
      ['The Right Expertise', 'We bring together specialised knowledge and capabilities to address different business needs.'],
      ['Structured Methodologies', 'We approach business development through clear frameworks and defined processes.'],
      ['Built for Sustainability', 'We focus on establishing strong foundations that support long-term business development.'],
    ] as Pair[],
    framework: 'Framework',
    lead: 'And just in case you’re curious about how we bring the different pieces together, here’s ', leadEnd: 'our framework:',
    steps: [
      ['Understand the Ambition', 'Identify the business vision, objectives, opportunities, and challenges.'],
      ['Connect the Strategy', 'Define the business model, direction, and roadmap.'],
      ['Build the Foundations', 'Establish the structure, processes, resources, and people required.'],
      ['Bring It to Life', 'Translate the plan into practical implementation and execution.'],
      ['Enable Sustainable Growth', 'Strengthen the business and create the foundations for its next stage.'],
    ] as Pair[],
  },
  careers: {title: 'Careers', head: careersHead.match(/[^.]+\./g)!.map(s => s.trim()), text: careersText.map(s => s.trim()), you: 'You'},
  contact: {
    title: 'Let’s CONNECT!', address: 'Al Khibeesi, Al Shallah street, Al Ain, Abu Dhabi UAE',
    name: 'Full Name', phone: 'Phone Number', email: 'Email', company: 'Company / Organization',
    interest: 'What are you interested in?', inquiry: 'Tell us more about your inquiry…', send: 'Send Message',
    // the alert that says how it went (form-alert.tsx)
    alerts: {
      check: 'Almost there',
      sending: ['Sending…', 'Your message is on its way.'],
      sent: ['Message sent', 'Thank you for reaching out. We will get back to you soon.'],
      failed: ['Message not sent', 'Something went wrong. Please try again or email us at'],
      close: 'Close',
    },
    errors: {name: 'Please add your name', email: 'Please add your email', format: 'Please check this email, e.g. name@example.com', and: '. '},
  },
  footer: {
    tag: 'CONNECTIONS THAT EMPOWER.', group: 'Part of ', companies: 'Sister Companies', support: 'Support', connect: 'Connect',
    rights: 'All rights reserved.', top: 'Back to top',
  },
  missing: {title: 'Page not found', text: 'This page could not be found.', home: 'Home'},
};
export type Copy = typeof en;

const ar: Copy = {
  meta: {title: 'Connected Ventures | روابط تمنحك القوة', description: 'نجمع قطع النجاح معًا.'},
  titles: {about: 'من نحن', subsidiaries: 'الشركات التابعة', services: 'الخدمات', 'why-us': 'لماذا نحن', careers: 'الوظائف', contact: 'تواصل معنا'},
  nav: {home: 'الرئيسية', about: 'من نحن', subsidiaries: 'الشركات التابعة', services: 'الخدمات', 'why-us': 'لماذا نحن', careers: 'الوظائف', contact: 'تواصل'},
  header: {home: 'Connected Ventures، الصفحة الرئيسية', open: 'فتح القائمة', close: 'إغلاق القائمة'},
  hero: {
    words: [['روا', 'بط'], ['تم', 'نحك'], ['القو', 'ة.']],
    label: 'روابط تمنحك القوة.', line: 'نجمع قطع النجاح معًا!', start: 'ابدأ الآن', cue: 'مرّر لتجميع القطع',
  },
  about: {
    section: 'من نحن ورسالتنا ورؤيتنا', print: 'روابط تمنحك القوة',
    about: ['من نحن', 'بصفتها الشركة المتخصصة في بناء الأعمال وتطويرها ضمن Connected Group، تجمع Connected Ventures الخبرات والموارد والدعم العملي اللازم لتحويل الطموح الريادي إلى أعمال ناجحة ومستدامة. ندرك أن بناء عمل تجاري يتطلب أكثر من فكرة رائعة. فهو يحتاج إلى الاستراتيجية والهيكل والأشخاص والعمليات والتنفيذ المناسب… وكلها تعمل معًا نحو رؤية مشتركة. ومن خلال التوجيه الاستراتيجي والمنهجيات المنظمة والتنفيذ العملي، نربط هذه العناصر الأساسية لنساعد الأفراد والمؤسسات على تأسيس أعمالهم وتقوية أسسها وإطلاق إمكاناتها للنمو.'],
    mission: ['الرسالة', 'أن نجمع العناصر الأساسية لنجاح الأعمال، ونربط بين الأشخاص والمعرفة والموارد والتنفيذ، لنساعد رواد الأعمال على تأسيس أعمال مستدامة وتطويرها وتنميتها.'],
    vision: ['الرؤية', 'أن نجعل امتلاك عمل ناجح أقرب منالًا، من خلال ربط الطموح بالخبرات والموارد والفرص المناسبة.'],
  },
  subsidiaries: {
    title: 'الشركات التابعة', visit: 'زيارة الموقع',
    lines: {
      Capital: 'الوصول إلى التمويل والحلول المالية',
      Conversions: 'اكتساب العملاء وتحويلهم',
      Identity: 'استراتيجية العلامة التجارية والتواصل',
      Flow: 'أتمتة الأعمال وتكاملها',
      Potential: 'التعلّم المؤسسي وتطوير القدرات',
      Systems: 'التكنولوجيا والابتكار الرقمي',
      Knowledge: 'التعلّم الشخصي والنمو المهني',
      Ventures: 'بناء الأعمال وتطويرها',
    },
  },
  services: {
    title: 'الخدمات',
    items: [
      ['تخطيط الأعمال', 'نحوّل أفكار الأعمال إلى خطط منظمة وقابلة للتنفيذ.'],
      ['الحوكمة وهندسة العمليات', 'نؤسس هياكل الأعمال وعملياتها وأطرها التشغيلية.'],
      ['تجارة إلكترونية جاهزة لك', 'نبني أعمال التجارة الإلكترونية ونديرها.'],
      ['التوظيف والاستقطاب', 'نصل الأعمال بالأشخاص والقدرات التي تحتاج إليها.'],
      ['الحلول المالية', 'نساعد رواد الأعمال والشركات على الوصول إلى خدمات نمذجة الأعمال ومسك الدفاتر المناسبة.'],
    ],
    ask: 'تسأل: من نُمكّن؟',
    answers: [
      ['رواد الأعمال الطموحون', 'للأفراد المستعدين لتحويل طموح أو فكرة إلى عمل قابل للنجاح.'],
      ['الطامحون إلى امتلاك عمل', 'للأفراد الذين يسعون إلى امتلاك عمل من خلال فرص منظمة ودعم عملي.'],
      ['أصحاب الأعمال الحاليون', 'لأصحاب الأعمال الذين يتطلعون إلى تقوية أسسهم وتحسين عملياتهم وتحقيق نمو مستدام.'],
    ],
  },
  why: {
    title: 'لماذا نحن؟',
    reasons: [
      ['منظور متكامل', 'نفهم كيف تعتمد عناصر العمل المختلفة بعضها على بعض.'],
      ['الاستراتيجية تلتقي بالتنفيذ', 'نربط تخطيط الأعمال بالتطبيق العملي.'],
      ['الخبرة المناسبة', 'نجمع المعرفة والقدرات المتخصصة لتلبية احتياجات الأعمال المختلفة.'],
      ['منهجيات منظمة', 'نتعامل مع تطوير الأعمال من خلال أطر واضحة وعمليات محددة.'],
      ['مبني للاستدامة', 'نركّز على إرساء أسس قوية تدعم تطوير الأعمال على المدى الطويل.'],
    ],
    framework: 'إطار العمل',
    lead: 'وإن كنت تتساءل كيف نجمع القطع المختلفة معًا، فإليك ', leadEnd: 'إطار عملنا:',
    steps: [
      ['فهم الطموح', 'نحدد رؤية العمل وأهدافه وفرصه وتحدياته.'],
      ['ربط الاستراتيجية', 'نحدد نموذج العمل واتجاهه وخارطة طريقه.'],
      ['بناء الأسس', 'نؤسس الهيكل والعمليات والموارد وفريق العمل المطلوب.'],
      ['تحويله إلى واقع', 'نترجم الخطة إلى تطبيق وتنفيذ عملي.'],
      ['تمكين النمو المستدام', 'نقوّي العمل ونضع أسس مرحلته التالية.'],
    ],
  },
  careers: {
    title: 'الوظائف', head: ['لا تبنِ مسيرة مهنية فحسب.', 'ابنِ أعمالًا.'], you: 'أنت',
    text: [
      'ماذا لو ساهم عملك في إحياء مشروع بأكمله؟ في Connected Ventures، نعمل عند ملتقى ريادة الأعمال والاستراتيجية والتنفيذ، ونحوّل طموحات الأعمال إلى مشاريع حقيقية. نبحث عن أشخاص يفكرون فيما هو أبعد من الوصف الوظيفي، ويبادرون، ويتحملون المسؤولية، ويدركون أن النتائج المؤثرة تأتي من رؤية الصورة الأكبر. سواء كنت تصوغ الاستراتيجيات، أو تنظّم العمليات، أو تطوّر الفرص، أو تساعد الأعمال على ترسيخ خطواتها، يمكن لمساهمتك أن تصبح جزءًا من شيء ملموس.',
      'إذا كنت تريد أن يترك عملك أكثر من مجرد سطر في سيرتك الذاتية، فهنا يمكنك أن تساعد في بناء شيء يدوم!',
    ],
  },
  contact: {
    title: 'لنتواصل!', address: 'الخبيصي، شارع الشلّة، العين، أبوظبي، الإمارات العربية المتحدة',
    name: 'الاسم بالكامل', phone: 'رقم الهاتف', email: 'البريد الإلكتروني', company: 'الشركة / المؤسسة',
    interest: 'ما الذي يهمك؟', inquiry: 'أخبرنا المزيد عن استفسارك…', send: 'إرسال الرسالة',
    alerts: {
      check: 'راجع بياناتك من فضلك',
      sending: ['جارٍ الإرسال…', 'لحظات وتصل رسالتك.'],
      sent: ['تم إرسال رسالتك', 'شكرًا لتواصلك، سنرد عليك في أقرب وقت.'],
      failed: ['لم يتم الإرسال', 'حدث خطأ ما. حاول مرة أخرى أو راسلنا على'],
      close: 'إغلاق',
    },
    errors: {name: 'من فضلك اكتب اسمك', email: 'من فضلك اكتب بريدك الإلكتروني', format: 'راجع البريد الإلكتروني، مثال: name@example.com', and: '، '},
  },
  footer: {
    tag: 'روابط تمنحك القوة.', group: 'جزء من ', companies: 'الشركات الشقيقة', support: 'الدعم', connect: 'تواصل معنا',
    rights: 'جميع الحقوق محفوظة.', top: 'العودة إلى الأعلى',
  },
  missing: {title: 'الصفحة غير موجودة', text: 'لم نتمكن من العثور على هذه الصفحة.', home: 'الرئيسية'},
};

export const COPY: Record<Lang, Copy> = {en, ar};
