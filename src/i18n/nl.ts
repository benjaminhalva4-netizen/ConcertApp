import type { TKey } from "./en";

export const nl: Record<TKey, string> = {
  "tab.discover": "Ontdek", "tab.explore": "Verken", "tab.favorites": "Favorieten", "tab.news": "Nieuws", "tab.profile": "Profiel",
  "greeting.morning": "Goedemorgen", "greeting.afternoon": "Goedemiddag", "greeting.evening": "Goedenavond",

  "common.back": "Terug", "common.cancel": "Annuleren", "common.clear": "Wissen", "common.close": "Sluiten", "common.done": "Klaar",
  "common.error": "Er ging iets mis", "common.loadMore": "Meer laden", "common.loading": "Laden…", "common.noResults": "Geen resultaten",
  "common.retry": "Opnieuw proberen", "common.save": "Opslaan", "common.seeAll": "Alles bekijken", "common.share": "Delen",

  "err.generic": "Dit kon niet worden geladen. Probeer het zo nog eens.", "err.genericTitle": "Laden mislukt",
  "err.network": "Je lijkt offline te zijn. Opgeslagen inhoud blijft beschikbaar; maak verbinding om te vernieuwen.", "err.networkTitle": "Geen verbinding",
  "err.notConfigured": "Deze build is nog niet met een backend verbonden. Voeg je Supabase- en Ticketmaster-sleutels toe (zie README).", "err.notConfiguredTitle": "Instellen nodig",
  "offline.banner": "Offline. Opgeslagen gegevens worden getoond",

  "home.featured": "Uitgelichte concerten", "home.trending": "Populaire artiesten", "home.popular": "Populair wereldwijd",
  "home.near": "In de buurt van {place}", "home.nearTitle": "Concerten bij jou in de buurt", "home.nearPrompt": "Kies een land en stad om shows bij jou in de buurt te zien.",
  "home.nearEmpty": "Geen aankomende concerten gevonden voor deze locatie.", "home.week": "Deze week", "home.weekEmpty": "Geen concerten gevonden voor de komende 7 dagen.",
  "home.recommended": "Aanbevolen artiesten", "home.recommendedPrompt": "Kies je favoriete genres en wij stellen artiesten voor.", "home.pickGenres": "Kies genres",
  "home.announced": "Recent aangekondigd", "home.genres": "Bekijk per genre", "home.emptyHelp": "Controleer je API-sleutels of probeer het later opnieuw.",

  "search.placeholder": "Artiesten, concerten, locaties, steden…", "search.recent": "Recente zoekopdrachten", "search.clearRecent": "Recente zoekopdrachten wissen",
  "search.suggestions": "Probeer een genre", "search.hint": "Zoek naar artiesten, concerten, festivals, locaties, steden of landen.",
  "search.artists": "Artiesten", "search.concerts": "Concerten", "search.festivals": "Festivals", "search.venues": "Locaties", "search.cities": "Steden", "search.countries": "Landen",
  "search.noResultsTitle": "Niets gevonden", "search.noResults": "Geen resultaten voor “{q}”. Controleer de spelling of probeer een bredere term.",

  "explore.title": "Verken", "explore.list": "Lijst", "explore.map": "Kaart", "explore.worldwide": "Wereldwijd",
  "explore.searchPlaceholder": "Zoek een stad of land", "explore.destinations": "Populaire bestemmingen", "explore.results": "{n} concerten gevonden",
  "explore.emptyTitle": "Geen concerten gevonden", "explore.emptyMessage": "Probeer een andere periode, ander genre of andere locatie.",
  "continent.Europe": "Europa", "continent.North America": "Noord-Amerika", "continent.South America": "Zuid-Amerika", "continent.Asia": "Azië", "continent.Oceania": "Oceanië", "continent.Africa": "Afrika",
  "map.emptyTitle": "Niets om op de kaart te tonen", "map.empty": "Geen van deze concerten heeft een locatie.",
  "map.webTitle": "Kaart zit in de mobiele app", "map.web": "De kaartweergave werkt in de Android- en iOS-app. Gebruik in de browser de lijstweergave.",
  "map.needsKeyTitle": "Kaart heeft een sleutel nodig", "map.needsKey": "Stel GOOGLE_MAPS_API_KEY in voor de build om de Android-kaart te activeren (zie README).",

  "filters.title": "Filters", "filters.reset": "Herstellen", "filters.apply": "Filters toepassen", "filters.any": "Alle", "filters.clearAll": "Alles wissen", "filters.remove": "Filter verwijderen",
  "filters.country": "Land", "filters.moreCountries": "Meer", "filters.searchCountry": "Zoek landen", "filters.city": "Stad", "filters.cityPlaceholder": "bijv. Berlijn",
  "filters.date": "Datum", "filters.dateAny": "Altijd", "filters.dateToday": "Vandaag", "filters.dateWeek": "Komende 7 dagen", "filters.dateWeekend": "Dit weekend",
  "filters.dateMonth": "Deze maand", "filters.date3Months": "Komende 3 maanden", "filters.dateCustom": "Eigen periode", "filters.from": "Van", "filters.to": "Tot",
  "filters.genre": "Genre", "filters.artist": "Artiest", "filters.artistPlaceholder": "Naam van artiest", "filters.venue": "Locatie", "filters.venuePlaceholder": "Naam van locatie",

  "event.date": "Datum en tijd", "event.dateTbd": "Datum nog te bevestigen", "event.venue": "Locatie", "event.price": "Ticketprijs",
  "event.priceFrom": "Vanaf {price}", "event.priceUnknown": "Prijs niet vermeld door de aanbieder", "event.getTickets": "Tickets kopen",
  "event.noTickets": "Geen officiële ticketlink beschikbaar", "event.openMaps": "Openen in kaarten", "event.about": "Over dit evenement",
  "event.source": "Eventgegevens: {source}", "event.artist": "Artiest", "event.lineup": "Line-up", "event.similar": "Vergelijkbare aankomende concerten",
  "event.statusOnSale": "Tickets beschikbaar", "event.statusOffSale": "Niet meer te koop", "event.statusCancelled": "Geannuleerd", "event.statusPostponed": "Uitgesteld", "event.statusRescheduled": "Verplaatst",

  "artist.follow": "Artiest volgen", "artist.following": "Je volgt", "artist.followA11y": "Volg {name}", "artist.unfollowA11y": "Stop met volgen van {name}",
  "artist.enableNotifs": "Zet meldingen aan in Profiel om bericht te krijgen over nieuwe shows.", "artist.about": "Over", "artist.bioSource": "Bron: {source}",
  "artist.listen": "Luisteren", "artist.tourDates": "Tourdata", "artist.noTourDates": "Er staan nu geen aankomende concerten vermeld.",
  "artist.news": "Laatste nieuws", "artist.noNews": "Geen recent nieuws over deze artiest in onze bronnen.",

  "fav.tabArtists": "Artiesten", "fav.tabConcerts": "Concerten", "fav.tabFestivals": "Festivals", "fav.following": "Gevolgd",
  "fav.followingTitle": "Gevolgd", "fav.savedTitle": "Opgeslagen artiesten", "fav.past": "Voorbij",
  "fav.emptyArtistsTitle": "Nog geen artiesten", "fav.emptyArtists": "Tik op het hartje bij een artiest om hem of haar hier te bewaren.",
  "fav.emptyConcertsTitle": "Geen opgeslagen concerten", "fav.emptyConcerts": "Tik op het hartje bij een concert om het hier te bewaren.",
  "fav.emptyFestivalsTitle": "Geen opgeslagen festivals", "fav.emptyFestivals": "Festivals die je opslaat verschijnen hier.", "fav.discover": "Ontdek concerten",
  "fav.guestNote": "Je gebruikt de app als gast. Favorieten worden op dit apparaat bewaard. Log in om ze met je account te synchroniseren.",
  "fav.addArtist": "Artiest opslaan", "fav.removeArtist": "Artiest uit favorieten verwijderen", "fav.addEvent": "Concert opslaan", "fav.removeEvent": "Concert uit favorieten verwijderen",

  "news.all": "Alles", "news.tours": "Tours", "news.concerts": "Concerten", "news.festivals": "Festivals", "news.readOn": "Lees op {source}",
  "news.emptyTitle": "Nu geen nieuws", "news.emptyMessage": "Trek omlaag om te vernieuwen of kijk later nog eens.", "news.someFailed": "{n} nieuwsbronnen waren niet bereikbaar.",

  "auth.signIn": "Inloggen", "auth.createAccount": "Account maken", "auth.signInOrCreate": "Inloggen of account maken", "auth.signOut": "Uitloggen",
  "auth.subtitle": "Met een account blijven je favorieten en instellingen op al je apparaten gelijk.", "auth.email": "E-mail", "auth.password": "Wachtwoord (min. 8 tekens)",
  "auth.invalidEmail": "Vul een geldig e-mailadres in.", "auth.shortPassword": "Gebruik minimaal 8 tekens.", "auth.noAccount": "Nieuw hier? Maak een account", "auth.haveAccount": "Al een account? Log in",
  "auth.confirmEmail": "Bijna klaar. Bevestig je e-mailadres via de mail die we stuurden en log daarna in.", "auth.continueGuest": "Doorgaan als gast",

  "profile.account": "Account", "profile.guest": "Gast", "profile.guestHint": "Log in om te synchroniseren tussen apparaten", "profile.changePhoto": "Foto wijzigen", "profile.displayName": "Weergavenaam",
  "profile.notifications": "Meldingen", "profile.notifyReminders": "Concertherinneringen", "profile.notifyRemindersHint": "De avond voor opgeslagen concerten",
  "profile.notifyFollowed": "Gevolgde artiesten", "profile.notifyFollowedHint": "Nieuwe concerten van artiesten die je volgt (account nodig)",
  "profile.notifyTours": "Touraankondigingen", "profile.notifyToursHint": "Tournieuws van artiesten die je volgt (account nodig)",
  "profile.location": "Mijn locatie", "profile.countries": "Favoriete landen", "profile.addCountry": "Land toevoegen", "profile.genres": "Favoriete genres",
  "profile.theme": "Thema", "profile.language": "Taal", "profile.langSystem": "Systeem", "profile.about": "Over de app",
  "profile.attribution": "Concertgegevens van Ticketmaster (plus Bandsintown en JamBase indien ingeschakeld). Artiestenbiografieën van Wikipedia. Nieuws uit de RSS-feeds van de uitgevers.",
  "profile.deleteTitle": "Account verwijderen", "profile.deleteBody": "Hiermee verwijder je je account, favorieten en instellingen definitief. Dit kan niet ongedaan worden gemaakt.", "profile.deleteConfirm": "Definitief verwijderen",

  "location.title": "Jouw locatie", "location.help": "Gebruikt voor “In de buurt” en de keuzes van deze week.", "location.choose": "Kies locatie", "location.chooseCountry": "Kies een land", "location.cityPlaceholder": "Stad (optioneel)",

  "notif.deniedTitle": "Meldingen staan uit", "notif.deniedBody": "Sta meldingen toe in de instellingen van je telefoon om dit aan te zetten.", "notif.openSettings": "Instellingen openen",
  "notif.signInTitle": "Account nodig", "notif.signInBody": "Meldingen over gevolgde artiesten worden naar de apparaten van je account gestuurd, dus log eerst in.",
  "notif.pushUnavailableTitle": "Pushmeldingen niet beschikbaar", "notif.pushNotDevice": "Pushmeldingen werken alleen op een echt apparaat.",
  "notif.pushNoProject": "Deze build heeft nog geen EAS-project-id (zie README).", "notif.pushError": "Dit apparaat kon niet worden geregistreerd. Probeer het opnieuw.",
  "notif.reminderTitle": "Morgen: {name}", "notif.reminderBody": "{when} bij {venue}. Vergeet je tickets niet.",
};
