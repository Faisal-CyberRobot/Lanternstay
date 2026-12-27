"""Writes server/db/catalog.json (sample data) and public/images/*.svg (original illustrations)."""
import json, os, re, sys, unicodedata
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "design"))
from art import city, hotel, room, terrace, breakfast

CITIES = [  # slug, art key, name, country, timezone, tax bps, sky, street names
 ("lisbon","lisbon","Lisbon","Portugal","Europe/Lisbon",600,"day","Rua do Sol"),
 ("istanbul","istanbul","Istanbul","Turkey","Europe/Istanbul",1000,"dusk","Akbıyık Caddesi"),
 ("kyoto","kyoto","Kyoto","Japan","Asia/Tokyo",1000,"day","Hanamikoji-dori"),
 ("marrakesh","marrakesh","Marrakesh","Morocco","Africa/Casablanca",800,"gold","Derb el Bahia"),
 ("new-york","newyork","New York","United States","America/New_York",1475,"dusk","Mercer Street"),
 ("dubai","dubai","Dubai","United Arab Emirates","Asia/Dubai",700,"day","Al Fahidi Street"),
]
# name, area, stars, base price in dollars (classic room), discount %
HOTELS = {
 "lisbon":[("Casa do Miradouro","Graça",4,160,15),("Palacete das Laranjeiras","Lapa",5,245,0),("Alfama Rooftop House","Alfama",4,171,0),("Cais Vinte e Um","Cais do Sodré",4,152,0),("Hotel Azulejo Nove","Baixa",3,118,0),("Pátio da Graça","Graça",3,98,0)],
 "istanbul":[("Bosphorus Lantern","Ortaköy",5,230,10),("Galata Steps Hotel","Galata",4,140,10),("Cedar Courtyard","Sultanahmet",4,132,0),("Kadıköy Corner","Kadıköy",3,84,0),("The Tulip Warehouse","Karaköy",4,165,0),("Minaret View Rooms","Fatih",3,79,0)],
 "kyoto":[("Hana Machiya House","Gion",4,190,12),("Kamo River Inn","Pontocho",3,130,12),("Moss Garden Ryokan","Arashiyama",5,340,0),("Paper Crane Lodge","Higashiyama",3,110,0),("Nishiki Market Hotel","Nakagyo",4,155,0),("Temple Walk Stay","Kiyomizu",4,175,0)],
 "marrakesh":[("Riad Dar Zellige","Medina",4,142,0),("Riad Saffron Door","Kasbah",3,88,0),("Palm Grove Palace","Palmeraie",5,310,10),("The Copper Fountain","Mellah",4,126,0),("Atlas Light Hotel","Gueliz",3,92,0),("Jasmine Terrace Riad","Medina",4,150,0)],
 "new-york":[("The Orchard Brick","SoHo",4,265,0),("Water Tower Hotel","Tribeca",5,420,0),("Elm and Ninth","East Village",3,189,0),("Harbor Line Rooms","DUMBO",4,240,8),("The Stoop House","West Village",4,285,0),("Midtown Signal","Midtown",3,175,0)],
 "dubai":[("Creekside Wind Tower","Al Fahidi",4,135,0),("Pearl Diver Hotel","Deira",3,82,0),("Marina Meridian","Dubai Marina",5,295,10),("Dune Gate Suites","Al Barsha",4,148,0),("Sailcloth Bay","Jumeirah",5,360,0),("Souk Lane Inn","Bur Dubai",3,76,0)],
}
TAGLINES = ["On the hill, above the noise","A courtyard behind a quiet door","Morning light in every room","A short walk to everything","Old walls, good beds","Come back to a calm room"]
WALLS = [("#F7E3C0","#E3C797","#D9734E"),("#F4F0E6","#D8D0BE","#5F7F8E"),("#9CC3D5","#7BA7BC","#D9734E"),("#B4614C","#96493A","#4A5560"),("#E0A47C","#C98659","#B96C42"),("#EFB9A4","#D99A84","#C9653F"),("#C5D6C3","#A7BCA5","#5C6B73")]
ROOMS = [("#F3E3D3","#D9734E"),("#E7EFEC","#0E5A50"),("#E6E9F2","#5B6FA8"),("#F6EAD2","#A8553A")]
SKIES = ["day","morning","dusk","gold"]

def slugify(s):
    s = s.replace("ı","i").replace("ö","o")
    s = unicodedata.normalize("NFKD", s).encode("ascii","ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+","-",s).strip("-")
def save(path, s):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path,"w").write(s.replace('<svg class="art"','<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"',1))

root = os.path.join(os.path.dirname(__file__), "..")
img = os.path.join(root, "public", "images")
out = {"cities": [], "hotels": []}
save(f"{img}/breakfast.svg", breakfast("Breakfast"))
save(f"{img}/hero.svg", city("lisbon","morning","Lisbon",(690,70),False).replace("xMidYMid","xMidYMin"))
n = 0
for slug, key, name, country, tz, tax, sky, street in CITIES:
    out["cities"].append({"slug":slug,"name":name,"country":country,"timezone":tz,"taxBps":tax})
    save(f"{img}/cities/{slug}.svg", city(key, sky, name))
    save(f"{img}/terraces/{slug}.svg", terrace(key, sky, "Terrace"))
    save(f"{img}/views/{slug}.svg", city(key, "dusk", name))
    for i,(hname, area, stars, price, disc) in enumerate(HOTELS[slug]):
        h = slugify(hname); w = WALLS[(n + i) % len(WALLS)]
        save(f"{img}/hotels/{h}.svg", hotel(key, *w, SKIES[(n+i)%4], hname, 2 if stars==3 else 3, (n+i)%3==1, (n+i)%4==3))
        count = 4 if stars == 5 else 3
        for r in range(count):
            wall, throw = ROOMS[(r + i) % 4] if h != "casa-do-miradouro" else ROOMS[r]
            save(f"{img}/rooms/{h}-{r+1}.svg", room(key, wall, throw, SKIES[(r+i)%4], "Room", r==2))
        out["hotels"].append({"city":slug,"slug":h,"name":hname,"area":area,"stars":stars,"basePrice":price,"discountPct":disc,
          "address":f"{street} {18 + i*7}, {area}, {name}","tagline":TAGLINES[(n+i)%6],"roomCount":count})
    n += 1
json.dump(out, open(os.path.join(root,"server","db","catalog.json"),"w"), ensure_ascii=False, indent=1)
print(len(out["hotels"]), "hotels")
