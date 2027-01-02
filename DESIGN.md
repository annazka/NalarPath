# NalarPath design

## Identity
A bright transit map for student reasoning. The public example branches from a single price into two simulated student routes and a worked solution. On the dashboard and in practice, eight stations show the active step. Keep examples explicitly labelled and separate from saved student activity.

## Typography and colour
Bricolage Grotesque Variable sets headings. Plus Jakarta Sans Variable sets body text, controls and diagram labels. Use navy #122240 on white or pale blue #edf2fb. Green #00704f identifies primary actions. Blue #2458e6 and orange #e4601d distinguish A and B. Green #0a9b6d traces the correct route. Keep letters, labels and a visible selection state alongside colour. Gold #ffc533 underlines the key contrast in the headline.

## Layout
The landing page uses a 1160 px reading area, a sticky navigation bar and a single primary action in the opening section. At 820 px and below switch to the vertical map and place its simulation label outside the drawing. At 420 px and below align the four route controls in two columns. Keep calls to action visible at 320 px and test with the longer language. Dashboard and practice use the same station marks and current-step ring.

## Motion and checks
The muted 15-second tour has English and Indonesian editions, MP4 and WebM sources, and still posters. Respect reduced motion and manual playback. Use tests/landing.spec.ts for hero bounds, map interaction, FAQ, video and practice resume. Keep English as the default and offer Indonesian throughout.
