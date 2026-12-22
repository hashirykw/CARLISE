export const SITE = { url: "https://carlise.nexlyr.solutions", email: "Guangdongcalise@gmail.com", phone: "+86 139 2582 9220", tel: "+8613925829220", wa: "8613925829220",
  company: "Guangdong Carlise Automotive Technology Co., Ltd.", address: "Building 28, Hongrun Valley Science and Technology Park, Qingcheng District, Qingyuan, Guangdong, China" };
export const LINES = [
  { id: "ppf", name: "Clear PPF", tab: "Clear PPF", big: "10 mil", min: 5, unit: "rolls", step: 1, moq: "5–10 rolls", lead: "5–12 days", days: 12, warranty: "5–10 years", base: "Aliphatic TPU, self-healing hydrophobic top coat", format: "6, 7.5, 8 or 10 mil", text: "Takes stone chips, swirls and bird etching instead of the paint. Gloss, matte or satin." },
  { id: "colour", name: "Colour PPF", tab: "Colour PPF", big: "1 roll", min: 1, unit: "rolls", step: 1, moq: "1 roll, stock colours", lead: "Ships from stock", days: 0, warranty: "5 years", base: "TPU with the same self-healing top coat", format: "1.52 × 15 m", text: "A colour change that still protects. Ten colours ship from stock in single rolls." },
  { id: "wrap", name: "Vinyl wrap", tab: "Vinyl wrap", big: "28 m", min: 10, unit: "rolls", step: 1, moq: "10–20 rolls", lead: "3–7 days", days: 7, warranty: "1–3 years", base: "PVC and PET, air-release adhesive", format: "1.52 m wide, pattern lines 1.52 × 28 m", text: "Gloss, matte, satin, metallic, carbon fibre, brushed, chameleon and 3D patterns." },
  { id: "tint", name: "Window tint", tab: "Window tint", big: "5–70%", min: 10, unit: "rolls", step: 1, moq: "10–20 rolls", lead: "5–10 days", days: 10, warranty: "3–7 years", base: "Dyed, carbon, ceramic and nano-ceramic IR", format: "5% to 70% VLT", text: "Cuts heat and glare without blocking phones or GPS. Custom VLT on private label." },
  { id: "arch", name: "Architectural film", tab: "Architectural", big: "2 mil", min: 0, unit: "m²", step: 50, moq: "Per project", lead: "Per project", days: 0, warranty: "On request", base: "Solar control, privacy, frosted and mirror", format: "2 mil, self-adhesive", text: "Glass film for offices, homes and public buildings, quoted per project." },
];
export const COLOURS = [["ferrari-red", "Ferrari Red", "Gloss", "#c1030f"], ["nardo-grey", "Nardo Grey", "Gloss", "#83888c"], ["midnight-purple", "Midnight Purple", "Metallic", "#3b1a63"], ["sapphire-blue", "Sapphire Blue", "Metallic", "#0a2ea8"], ["chameleon", "Chameleon", "Colour-shift", "linear-gradient(135deg,#4a1391,#009c8d)"], ["emerald-green", "Emerald Green", "Metallic", "#04482b"], ["champagne-gold", "Champagne Gold", "Metallic", "#b38f62"], ["mclaren-orange", "McLaren Orange", "Gloss", "#ee5a06"], ["sunflower-yellow", "Sunflower Yellow", "Gloss", "#f2ab00"], ["tiffany-blue", "Tiffany Blue", "Gloss", "#45bdb8"]];
export const PINS = [["hq", "Qingyuan", 23.73, 112, "Factory and head office"], ["sh", "Shanghai", 31.42, 121.96, "Automechanika 2026"], ["dxb", "Dubai", 25.7, 56, "One-way tint"], ["ruh", "Riyadh", 23.73, 47.29, "Automotive tint"], ["irq", "Iraq", 33.26, 43.56, "Rabar Shop, distributor"], ["nbo", "Nairobi", -1.65, 37.33, "Value tint"], ["bkk", "Bangkok", 13.45, 100.8, "Blackout tint"]];
export const FAQ = [
  ["What is the minimum order?", "Stock colour PPF ships from a single roll. Production runs start at 5–10 rolls for clear PPF and 10–20 rolls for wrap film and window tint. Custom colours depend on the specification."],
  ["How long does production take?", "Wrap film takes 3–7 days, PPF 5–12 days and window tint 5–10 days. Custom and private label orders can take longer. We confirm dates on your proforma invoice."],
  ["What warranty do you give?", "PPF carries 5–10 years depending on the line, window tint 3–7 years and wrap film 1–3 years. Actual cover depends on climate and use. Rolls with manufacturing defects or shipping damage are replaced or refunded."],
  ["Can you deliver duties paid?", "Yes. DDP is available to the USA, Europe, the Middle East and Southeast Asia. We also ship full and part containers by sea, by air, by express (DHL, UPS, FedEx) and by rail."],
  ["Can I test the film before ordering?", "Yes. Sample kits are free for distributors, and the swatch set comes as Book A and Book B in one box. For private label, our R&D team makes samples to your specification for approval."],
  ["What is the difference between PPF and vinyl wrap?", "PPF is a thick clear or coloured TPU that takes stone chips and scratches and heals light marks. Vinyl wrap is thinner and is made for changing colour and finish, not for impact protection."],
];
export const FAQ2 = [
  ["What materials do you use?", "PPF and colour PPF use aliphatic TPU made with premium U.S. materials. Wrap films are PVC and PET. Films are tested for tensile strength, adhesion and weather resistance."],
  ["Do you provide installation instructions?", "Yes: install videos, manuals, heat-gun temperature guidance and tool recommendations. Install kits with squeegee, blade and microfibre cloth are available."],
  ["How should rolls be stored?", "In a cool, dry place away from direct sunlight and high heat, ideally at 18–28 °C."],
  ["What if a roll arrives damaged?", "Rolls with manufacturing defects or shipping damage are replaced or refunded. Send photos and the roll label to your account manager."],
  ["Can I visit the factory?", "Yes. Buyers visit us in Qingyuan, about an hour from Guangzhou, by appointment."],
];

/* real photographs published by Carlise */
export const CARS = [
  ["x-car-chameleon", 1400, 733, "Chameleon", "Colour-shift film, side view", "w"],
  ["x-car-red", 1200, 878, "Ferrari Red", "Colour PPF, TPU"],
  ["x-car-forged2", 1000, 1000, "Sparkle silver", "Vinyl wrap"],
  ["x-car-blue", 1000, 857, "Black Crystal Blue", "Colour PPF, TPU"],
  ["x-car-purple", 1000, 1003, "Midnight Purple", "Colour PPF"],
  ["x-car-pink-close", 1200, 809, "Pink gloss", "Colour film, close up", "w"],
  ["x-car-green", 1000, 999, "Deep green", "Colour PPF, wet-look TPU"],
  ["x-car-mirror", 1100, 889, "Chameleon", "Mirror and A-pillar"],
  ["x-car-lilac", 1200, 899, "Silver Purple", "Colour PPF, TPU"],
  ["x-carbon-interior", 1000, 737, "Gold carbon fibre", "Vinyl wrap on trim"],
];
export const TOUR = [
  ["Coating", "Clear TPU made with U.S. raw material gets its top coat and adhesive in the dust-free hall. Thickness, gloss and haze are read on the line.", "x-hall-card", 1400, 817, "Coating line behind glass in the Carlise dust-free hall"],
  ["Slitting", "Wide master rolls are cut to 1.52 m, or to the width you order, on German-built machines.", "x-slit", 1500, 931, "Operators in clean-room coats running a slitting machine"],
  ["Winding", "Film is wound on thick paper cores at 15 m, 28 m or your own length.", "x-cores2", 934, 568, "Rows of finished film rolls standing on the factory floor"],
  ["Testing", "Self-healing, scratch, puncture, tear, adhesion and peel. Every roll leaves with a batch label.", "x-test", 1152, 842, "Metal brush leaving circular scratches on a coated panel during a self-healing test"],
  ["Boxed stock", "Packed in Carlise cartons or in yours. Stock colours ship from a single roll.", "x-stock2", 928, 561, "Warehouse shelves stacked with red and black CLS film cartons"],
];
/* answers for the export desk: keywords, reply */
export const DESK = [
  ["Minimum order", "minimum moq order small quantity how many rolls single one roll", "Stock colour PPF ships from 1 roll. Clear PPF starts at 5–10 rolls, wrap and window tint at 10–20 rolls. Architectural film is quoted per project."],
  ["Lead time", "lead time long production days when ready fast delivery stock", "Wrap takes 3–7 days, clear PPF 5–12 days and window tint 5–10 days. Stock colours ship straight away. Custom work can take longer and is confirmed on your proforma invoice."],
  ["Private label", "private label logo brand oem odm own name carton box print design", "Yes. We print your logo on the liner, core, cartons and labels, and match colour, thickness, width and VLT. You approve a sample before production. <a href=\"private-label.html\">Try your name on a carton</a>."],
  ["Free samples", "sample samples test swatch book kit try", "Sample kits are free for distributors, and the swatch set comes as Book A and Book B. Tick “free sample kit” on the <a href=\"contact.html\">quote sheet</a>."],
  ["Prices", "price prices cost how much quote quotation list rate usd dollar cheap", "Prices depend on the film, quantity and destination, so export sales quotes each order. Add your rolls to the <a href=\"contact.html\">quote sheet</a> and send it on WhatsApp."],
  ["Shipping", "ship shipping freight ddp duty duties customs sea air dhl container port fob cif country", "Sea, air, express and rail. Duties-paid (DDP) delivery covers the USA, Europe, the Middle East and Southeast Asia. Export documents are included."],
  ["Warranty", "warranty guarantee yellow yellowing last years damage damaged defect", "PPF carries 5–10 years, window tint 3–7 and wrap 1–3, depending on the line, climate and use. Rolls with manufacturing or shipping damage are replaced or refunded."],
  ["Become a distributor", "distributor distribution dealer agent exclusive territory partner wholesale", "Send your company, country and rough monthly volume. You get trade prices, free sample kits, training and marketing support. <a href=\"distribution.html\">How distribution works</a>."],
  ["Visit the factory", "visit factory address where located location tour qingyuan guangzhou", "Building 28, Hongrun Valley Science and Technology Park, Qingyuan, about an hour from Guangzhou. Visits are by appointment on WhatsApp."],
  ["PPF or wrap?", "difference ppf wrap vinyl which film better protect colour change", "PPF is thick TPU that takes stone chips and heals light scratches. Vinyl wrap is thinner and is for changing colour and finish. Colour PPF does both."],
  ["Certificates", "certificate certificates iso sgs reach rohs msds test report", "ISO quality management, SGS testing, and MSDS, RoHS and REACH paperwork with your export documents."],
];
