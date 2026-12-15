-- Margdarshak: GPS Road Safety Alert System
-- Seed Data: 10 Accident-Prone Zones around Jaipur, Rajasthan

INSERT INTO accident_zones (name, latitude, longitude, severity, description) VALUES
  (
    'Durgapura Intersection',
    26.8467, 75.8070,
    'high',
    'Very busy four-way junction near Durgapura railway station. Frequent collisions during peak hours due to poor signalling.'
  ),
  (
    'Ajmer Road – Rambagh Circle',
    26.8952, 75.8059,
    'high',
    'Heavy commercial vehicle traffic on Ajmer Road near Rambagh Circle. High-speed collisions reported frequently.'
  ),
  (
    'Tonk Road – Sanganer Junction',
    26.7912, 75.8120,
    'medium',
    'Near Sanganer airport approach road. Mixed traffic from trucks and two-wheelers causes frequent accidents.'
  ),
  (
    'Sikar Road – Vidyadhar Nagar',
    26.9535, 75.8030,
    'high',
    'Undivided highway stretch with blind curves. Multiple fatalities recorded in the past two years.'
  ),
  (
    'Delhi Road – Chomu Chowk',
    26.9992, 75.8373,
    'medium',
    'High traffic density on NH48 entry point. Irregular speed breakers and insufficient lighting.'
  ),
  (
    'Agra Road – Sikandra Overbridge',
    26.9127, 75.8892,
    'high',
    'Overbridge with narrow lanes and missing guard rails. Multiple rollover accidents reported.'
  ),
  (
    'Kartarpura Industrial Area',
    26.9243, 75.7706,
    'low',
    'Industrial zone with slow-moving heavy vehicles. Minor accidents due to poor road surface.'
  ),
  (
    'Malviya Nagar Flyover',
    26.8586, 75.8014,
    'medium',
    'Flyover approach has a sharp descent. Wet weather increases skidding risk significantly.'
  ),
  (
    'Amber Road – Nahargarh Turn',
    26.9733, 75.8419,
    'low',
    'Hilly road near Nahargarh Fort. Narrow lanes and tourist congestion on weekends.'
  ),
  (
    'Vaishali Nagar Crossing',
    26.9106, 75.7439,
    'medium',
    'Busy residential area crossing without traffic signals. Pedestrian accidents and rear-end collisions common.'
  );
