"""Bake the Tokyo Stroll map. pip install mapbox-vector-tile shapely

Run from the repository root. The 409 MiB CityGML archive and vector tiles
stay in _local. Only the derived ODbL database ships with the game.
"""
from collections import defaultdict
import gzip
import heapq
import json
import math
from pathlib import Path
from urllib.request import urlopen, urlretrieve
from xml.etree import ElementTree as ET
from zipfile import ZipFile

import mapbox_vector_tile
from shapely import box, line_merge, union_all, STRtree, Polygon, LineString, Point, prepare
from shapely.geometry import shape
from shapely.geometry.polygon import orient

CACHE = Path('_local/sumida')
OUT = Path('page/game/tokyo-stroll/district.js')
WEST, NORTH = -1670, -1400  # Include the grounds behind the main hall at Sensō-ji.
SOUTH, EAST = 1670, 1530  # Keep the full Olinas site and Kinshi Park inside the playable area.
LAT, LON = 35.703, 139.802
N = 2**14
X = (LON + 180) / 360 * N
Y = (1 - math.asinh(math.tan(math.radians(LAT))) / math.pi) * N / 2
SIZE = 40075016 * math.cos(math.radians(LAT)) / N
BOUNDS = box(WEST, NORTH, EAST, SOUTH)


def parts(g, kind):
    if g.is_empty:
        return
    if g.geom_type == kind:
        yield g
    elif hasattr(g, 'geoms'):
        for piece in g.geoms:
            yield from parts(piece, kind)


def tiles():
    CACHE.mkdir(parents=True, exist_ok=True)
    url = None
    for x in range(math.floor(X+WEST/SIZE), math.ceil(X+EAST/SIZE)):
        for y in range(math.floor(Y+NORTH/SIZE), math.ceil(Y+SOUTH/SIZE)):
            filename = CACHE / f'{x}-{y}.pbf'
            if not filename.exists():
                if url is None:
                    url = json.load(urlopen('https://tiles.openfreemap.org/planet', timeout=30))['tiles'][0]
                filename.write_bytes(urlopen(url.format(z=14, x=x, y=y), timeout=60).read())
            raw = filename.read_bytes()
            if raw.startswith(b'\x1f\x8b'):
                raw = gzip.decompress(raw)

            def project(a, b):
                return (x + a/4096 - X)*SIZE, (y + b/4096 - Y)*SIZE

            data = mapbox_vector_tile.decode(raw, default_options={'y_coord_down': True, 'transformer': project})
            # Trim tile buffers before merging roads, buildings and riverbanks.
            tile = box(*project(0, 0), *project(4096, 4096)).intersection(BOUNDS)
            for layer in ['transportation', 'building', 'landcover', 'water', 'poi', 'place', 'transportation_name']:
                for f in data[layer]['features']:
                    g = shape(f['geometry'])
                    if not g.is_valid:
                        g = g.buffer(0)
                    if g.intersects(tile):
                        yield layer, f['properties'], g.intersection(tile)


def line(path):
    return [round(v * 10) for p in path.coords for v in p]


def ring(r):
    return line(r)[:-2]


def polygons(g):
    result = []
    for part in parts(g.simplify(0.21), 'Polygon'):
        if part.area < 0.7:
            continue
        poly = orient(part)
        result.append([ring(poly.exterior)] + [ring(h) for h in poly.interiors if h.length > 4])
    return result


def kuramae_crossing(x, z):
    return math.hypot(x+6980, z-2640) < 140


def guidance(centerlines):
    """Pedestrian connectivity and backlinks to the street near Skytree.

    The game matches the split edges to the same directed roads as traffic.
    """
    graph = defaultdict(dict)
    boundary = BOUNDS.buffer(-46)
    roads = union_all(centerlines, grid_size=0.1).intersection(boundary)
    for segment in parts(roads, 'LineString'):
        points = [(round(x*10), round(z*10)) for x, z in segment.coords]
        for a, b in zip(points, points[1:]):
            graph[a][b] = graph[b][a] = math.dist(a, b)
    # The two Route 315 carriageways cross above the riverside street.
    # Remove the false turns created by planar noding, retaining each lane.
    for node in list(graph):
        if not kuramae_crossing(*node) or len(graph[node]) != 4:
            continue
        across = [p for p in graph[node] if abs(p[0]-node[0]) > abs(p[1]-node[1])]
        if len(across) == 2:
            a, b = across
            for p in across:
                del graph[p][node], graph[node][p]
            graph[a][b] = graph[b][a] = math.dist(a, b)
    target = min(graph, key=lambda p: math.dist(p, (8080, -7096)))
    queue, costs, toward = [(0, target)], {target: 0}, {target: None}
    while queue:
        length, node = heapq.heappop(queue)
        if length > costs[node]:
            continue
        for end, step in graph[node].items():
            d = length + step
            if d < costs.get(end, math.inf):
                costs[end] = d
                toward[end] = node
                heapq.heappush(queue, (d, end))
    ids = {node: i for i, node in enumerate(toward)}
    return [[*node, ids.get(parent, -1), *sorted(ids[end] for end in graph[node])] for node, parent in toward.items()]



PLATEAU = 'https://www.geospatial.jp/ckan/dataset/plateau-13107-sumida-ku-2025'
ARCHIVE = ('https://assets.cms.plateau.reearth.io/assets/a6/8b550a-071a-4e70-9296-4dc203a0065f/'
           '13107_sumida-ku_pref_2025_citygml_1_op.zip')
# These entries get dedicated models instead of generic windows.
MODELS = {
    'e313a5bf': 'museumPlaza', '0ff299e1': 'swordMuseum', '223cda97': 'docomo',
    'cebb9c87': 'sumoGate', 'e6d711ca': 'sumoEntry', 'ef9a817e': 'sumoLift',
    'b823cd12': 'sumoGallery', '8202cc05': 'sumoGallery',
    '44627c28': 'kokugikan', 'bd9051ca': 'museum', '8e5d0701': 'memorial',
    'cd4ade1f': 'hall', '8c866aa2': 'asahi', '58ab8c46': 'solamachi',
    'b4bb67fa': 'brastel', '3f3e152d': 'castalia', '39c102e1': 'basudev',
    '736c73f0': 'olinas', 'ca2dbf67': 'olinasOffice', 'cea4e12c': 'olinasNorth',
    '83c6da20': 'olinasCore',
    'fba2bb73': 'noren', '52e263c2': 'station',
    'a7596d14': 'norenCanopy', '7a301435': 'norenSoba',
    '4d40f65e': 'doaiWall',
    'b2c94b11': 'doai',
    'a9f2d1c9': 'doaiPlant',
    'f8f9952a': 'doaiShop',
    '039b417b': 'doaiLobby',
    '0de8ed16': 'doaiTower',
    'efbd30d7': 'doaiEmergency',
    'a584c0f4': 'doaiLink', '0eac0124': 'doaiPassage',
}


# Municipality (5 digits) and town (3 digits) in the CityGML attribute.
# The final three digits give the chome. Link to OSM's bilingual labels.
TOWNS = {
    '13106002': '浅草', '13106010': '雷門', '13106013': '蔵前',
    '13106015': '寿', '13106016': '駒形', '13106021': '西浅草',
    '13106025': '花川戸', '13106033': '柳橋',
    '13107001': '吾妻橋', '13107002': '石原', '13107003': '押上',
    '13107004': '亀沢', '13107007': '錦糸', '13107008': '江東橋',
    '13107010': '太平', '13107012': '立川', '13107013': '千歳',
    '13107015': '業平', '13107016': '東駒形', '13107020': '本所',
    '13107021': '緑', '13107022': '向島', '13107024': '横網',
    '13107025': '横川', '13107026': '両国',
}


def address(building, codes):
    code = building.findtext(
        '{*}stringAttribute[@name="13+区市町村コード+大字・町コード+町・丁目コード"]/{*}value', '')
    if len(code) != 11 or code[:8] not in TOWNS or code[-1] not in '123456789':
        return -1
    name = TOWNS[code[:8]] + '〇一二三四五六七八九'[int(code[-1])] + '丁目'
    return codes.get(name, -1)


def survey(codes):
    """Read PLATEAU's roof outlines and attributes in JGD2011 lat/lon order.

    Read one feature at a time. The archive also covers parts of
    neighbouring wards.
    """
    path = CACHE / 'sumida-2025.zip'
    if not path.exists():
        urlretrieve(ARCHIVE, path.with_suffix('.part'))
        path.with_suffix('.part').replace(path)
    with ZipFile(path) as archive:
        for name in sorted(archive.namelist()):
            if not name.startswith('udx/bldg/') or not name.endswith('.gml'):
                continue
            mesh = name.split('/')[2].split('_')[0]
            south = (int(mesh[:2]) + int(mesh[4])/8 + int(mesh[6])/80) * 2/3
            west = 100 + int(mesh[2:4]) + int(mesh[5])/8 + int(mesh[7])/80
            if not box(west, south, west+1/80, south+1/120).intersects(
                box(LON+WEST/90000, LAT-SOUTH/111000, LON+EAST/90000, LAT-NORTH/111000)):
                continue
            with archive.open(name) as src:
                for _, el in ET.iterparse(src):
                    if el.tag.endswith('}appearanceMember'):
                        el.clear()
                    if not el.tag.endswith('}cityObjectMember'):
                        continue
                    b = el[0]
                    el.clear()
                    roof = b.find('.//{*}lod0RoofEdge//{*}posList')
                    if roof is None:
                        continue
                    poly = projected_polygon(roof)
                    if not BOUNDS.intersects(poly) or poly.area < 8:
                        continue
                    height = float(b.findtext('{*}measuredHeight') or 0)
                    floors = int(b.findtext('{*}storeysAboveGround') or 0)
                    use = int(b.findtext('{*}usage') or 461)
                    model = MODELS.get(b.get('{http://www.opengis.net/gml}id', '')[5:13])
                    if height < 2 or height > 250 and not model:
                        continue
                    # 9999 is a missing value. Some low annexes share the
                    # storey count of a tower on the same plot.
                    if floors < 1 or not 2.3 <= height/floors <= 6:
                        floors = max(1, round(height / 3.4))
                    for p in parts(poly.buffer(0).intersection(BOUNDS), 'Polygon'):
                        yield p, round(height, 1), floors, use, address(b, codes), model


def pavement_survey():
    """TrafficArea separates road, intersection and sidewalk in LOD2.

    Geometry for furniture and individual trees only covers the very
    eastern margin of the simulation. Use the curb lines elsewhere.
    """
    surface = defaultdict(list)
    with ZipFile(CACHE / 'sumida-2025.zip') as archive:
        for name in sorted(archive.namelist()):
            if not name.startswith('udx/tran/') or not name.endswith('.gml'):
                continue
            with archive.open(name) as src:
                for _, el in ET.iterparse(src):
                    if not el.tag.endswith('}cityObjectMember'):
                        continue
                    road = el[0]
                    el.clear()
                    if road.findtext('.//{*}sectionType') in ('2', '5', '6', '7'):
                        continue
                    for part in road.findall('.//{*}TrafficArea'):
                        code = part.findtext('{*}function')
                        if code not in ('1000', '1020', '2000'):
                            continue
                        for ring in part.findall('{*}lod2MultiSurface//{*}exterior//{*}posList'):
                            poly = projected_polygon(ring)
                            if not poly.intersects(BOUNDS):
                                continue
                            surface[code].append(poly.buffer(0).intersection(BOUNDS))
    print('Traffic areas', {k: len(v) for k,v in surface.items()}, flush=True)
    return (union_all(surface['1000'] + surface['1020'], grid_size=.1),
            union_all(surface['2000'], grid_size=.1))


def projected_polygon(ring):
    coords = iter(map(float, ring.text.split()))
    return Polygon([((lon-LON)*N*SIZE/360,
                     ((1-math.asinh(math.tan(math.radians(lat)))/math.pi)*N/2-Y)*SIZE)
                    for lat, lon, _ in zip(coords, coords, coords)])


def intersection_points(roads):
    """OSM centre lines can continue through a junction without a vertex.
    Retain the angle and width of each approach for zebra crossings."""
    segments = []
    props = []
    for width, _, coords in roads:
        if width < 5:
            continue
        pts = [(x/10, z/10) for x,z in zip(coords[::2], coords[1::2])]
        for a,b in zip(pts,pts[1:]):
            if a == b:
                continue
            segments.append(LineString([a,b]))
            props.append((width, round(math.atan2(b[0]-a[0], a[1]-b[1]),4)))
    tree = STRtree(segments)
    nodes = {}
    for i,path in enumerate(segments):
        w,a = props[i]
        if w < 7:
            continue
        for j in tree.query(path, predicate='intersects'):
            v,b = props[j]
            if w < v or abs(math.sin(a-b)) < .77:
                continue
            p = path.intersection(segments[j])
            if p.geom_type != 'Point':
                continue
            k = round(p.x*10),round(p.y*10)
            if kuramae_crossing(*k):
                continue
            if k not in nodes or w+v > sum(nodes[k][:2]):
                nodes[k] = w,v,a,b
    return [[*k,*nodes[k]] for k in sorted(nodes)]


def buildings_for_game(buildings, road, districts):
    records = list(survey({name: i for i, name in enumerate(districts)}))
    print('PLATEAU features', len(records), flush=True)
    surveyed = STRtree([r[0] for r in records])
    # Fall back to OSM in gaps and outside the surveyed area, without
    # double-building plots or filling the space under railway platforms.
    for height, surfaces in sorted(buildings.items()):
        for poly in parts(union_all(surfaces, grid_size=0.1), 'Polygon'):
            if poly.area < 8 or poly.area > 5000:
                continue
            if len(surveyed.query(poly.buffer(-0.6), predicate='intersects')):
                continue
            records.append((poly, height, 0, 0, -1, None))
    street = road.buffer(-0.75, quad_segs=2)
    prepare(street)
    houses = []
    for poly, height, floors, use, area, model in records:
        # Roof eaves can overhang the carriageway. Preserve through streets
        # for cars, including the crossings under the elevated railway.
        if street.intersects(poly):
            poly = poly.difference(street)
        for p in parts(poly.simplify(0.27), 'Polygon'):
            if p.area < 8:
                continue
            r = ring(orient(p).exterior)
            row = [height, r, floors, use, area]
            if model:
                row.append(model)
            houses.append(row)
    return houses


CATEGORIES = {
    'dining': 'restaurant fast_food deli food_court',
    'drinks': 'pub bar biergarten',
    'coffee': 'cafe ice_cream confectionery bakery pastry chocolate',
    'grocery': 'supermarket convenience greengrocer seafood butcher alcohol frozen_food',
    'health': 'pharmacy chemist optician',
    'stay': 'hotel hostel guest_house',
    'service': 'hairdresser laundry dry_cleaning beauty bank post_office estate_agent car_repair',
    'shop': 'books bicycle clothes furniture department_store mall mobile_phone electronics florist gift shoes '
            'sports jewelry bag toys tobacco stationery hardware variety_store second_hand cosmetics',
}
CATEGORY = {k: group for group, values in CATEGORIES.items() for k in values.split()}


def commerce(pois, houses, roads):
    """Keep source positions for map pins. Store separate façade anchors.

    A storefront needs an edge facing a street with a clear sight line.
    Avoid pasted-on signs on the back wall, upper-storey tenants and shops
    inside the mall. A long frontage may have several adjacent businesses.
    """
    polys = [Polygon([(x/10, z/10) for x, z in zip(r[::2], r[1::2])]).buffer(0) for _, r, *_ in houses]
    index = STRtree(polys)
    lines = [LineString([(x/10, z/10) for x, z in zip(r[::2], r[1::2])]) for _, _, r in roads]
    streets = STRtree(lines)
    occupied = defaultdict(list)
    shops = []
    for (x, z, name), (group, en, level) in pois.items():
        pt = Point(x/10, z/10)
        shop = [x, z, group, name, en]
        shops.append(shop)
        if level != 0 or (1170 < pt.x < 1418 and 212 < pt.y < 319) or (608 < pt.x < 1005 and -866 < pt.y < -738):
            continue
        candidates = []
        for k in index.query(pt, predicate='dwithin', distance=6):
            poly = polys[k]
            gap = poly.distance(pt)
            height, ring, _, _, _, *model = houses[k]
            if height < 2.65 or model and model[0] not in ('station', 'noren', 'norenCanopy'):
                continue
            xy = list(zip(ring[::2], ring[1::2]))
            for j, ((ax, az), (bx, bz)) in enumerate(zip(xy, xy[1:]+xy[:1])):
                length = math.hypot(bx-ax, bz-az)/10
                if length < 2.5:
                    continue
                dx, dz = (bx-ax)/10/length, (bz-az)/10/length
                u = (pt.x-ax/10)*dx + (pt.y-az/10)*dz
                u = max(1.23, min(length-1.23, u))
                a, b = ax/10+dx*u, az/10+dz*u
                wall_distance = math.hypot(pt.x-a, pt.y-b)
                if wall_distance > 17:
                    continue
                ray = LineString([(a+dz*0.18, b-dx*0.18), (a+dz*24, b-dx*24)])
                # The west entrance faces the station forecourt.
                forecourt = model == ['noren'] and dz < -0.9
                best = 10 if forecourt else math.inf
                for i in streets.query(ray, predicate='intersects'):
                    d = Point(a,b).distance(ray.intersection(lines[i]))
                    best = min(best, max(0, d-roads[i][0]/2))
                if best > 17:
                    continue
                front = LineString([ray.coords[0], ray.interpolate(max(0.3, best-0.45))])
                if len(index.query(front, predicate='intersects')):
                    continue
                score = gap*4 + wall_distance + 0.4*best + 2*max(0, 4-length)
                candidates.append((score, int(k), j, length, u))
        for score, k, j, length, u in sorted(candidates):
            if score > candidates[0][0]+4:
                break
            other = occupied[k, j]
            if any(abs(s-u) < 2.65 for s, _ in other):
                continue
            other.append((u, shop))
            shop.extend([k, j, round((u-length/2)*10), 0])
            break
    for (k, j), tenants in occupied.items():
        r = houses[k][1]
        a, b = r[j*2:j*2+2], (r + r[:2])[j*2+2:j*2+4]
        length = math.dist(a, b)/10
        for u, shop in tenants:
            span = min(12 if shop[2] == 'grocery' else 8, length-0.12)
            if len(tenants) > 1:
                span = min(span, 2*min(u, length-u)-0.06, min(abs(u-q) for q, _ in tenants if q != u)-0.15)
            center = max(span/2, min(u, length-span/2))
            shop[-2:] = [round((center-length/2)*10), round(span*10)]
    print('Mapped street fronts', sum(len(s)>5 for s in shops))
    return shops



def update_branches(pois):
    # The two stores on the corner of Midori 3 closed in December 2025.
    # https://sumida.goguynet.jp/2025/12/26/mybasmidori3-hakoda/
    for key in list(pois):
        x, z, name = key
        if name in ('まいばすけっと', 'ハコダ家具') and math.hypot(x-2722, z-9100) < 110:
            del pois[key]

    # My Basket locations, address suffixes and normal opening hours from
    # https://www.mybasket.co.jp/shop/detail/{id}.html. Keep the mapped
    # entrance when present. An official pin can be the building centre.
    branches = {}
    for code, lon, lat, branch, suffix, start, end in [
        (2384, 139.795761, 35.709206, '雷門2丁目', '4-9', 7, 24),
        (32923, 139.804565, 35.704134, '本所3丁目', '22-11', 8, 23),
        (33685, 139.809928, 35.697731, '錦糸町駅北', '5-17', 7, 24),
        (33741, 139.791520, 35.705678, '蔵前駅前', '19-7', 7, 23),
        (3409, 139.808975, 35.708359, 'とうきょうスカイツリー駅南', '14-1', 8, 23),
        (37534, 139.806108, 35.701517, '墨田石原4丁目', '35-16', 7, 24),
        (5163, 139.809448, 35.695816, '錦糸町駅西', '15-1', 7, 23),
        (5676, 139.799042, 35.696724, '両国駅東', '4-5', 7, 24),
        (6183, 139.805405, 35.698431, '亀沢4丁目', '25-15', 7, 24),
        (70857, 139.803942, 35.697409, '亀沢3丁目', '19-8', 7, 24),
        (7287, 139.810913, 35.708098, '業平1丁目', '9-10', 8, 23),
        (73422, 139.793266, 35.705411, '蔵前駅北', '1-1', 7, 24),
        (74175, 139.793817, 35.695533, '両国駅東口', '26-8', 7, 24),
        (75552, 139.798130, 35.706040, '東駒形1丁目', '15-12', 8, 23),
        (76212, 139.810650, 35.712200, 'とうきょうスカイツリー駅北', '41-14', 7, 24),
        (76814, 139.801280, 35.694480, '墨田緑2丁目', '13-7', 8, 24),
        (8710, 139.811095, 35.701170, '墨田太平1丁目', '22-12', 7, 24),
        (9493, 139.803685, 35.708738, '本所吾妻橋駅前', '3-13', 7, 24),
        (9582, 139.813187, 35.695057, '錦糸町駅前', '9-7', 7, 24),
    ]:
        x = round(((lon + 180) / 360 * N - X) * SIZE * 10)
        z = round(((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) * N / 2 - Y) * SIZE * 10)
        company = 'まいばすけっと'
        closest = min((k for k in pois if k[2] == company),
                      key=lambda k: math.hypot(k[0]-x, k[1]-z), default=None)
        if closest is None or math.hypot(closest[0]-x, closest[1]-z) > 230:
            closest = x, z, company
            pois[closest] = ('grocery', 'My Basket', 0)
        branches[closest] = [suffix, start, end, branch, code]
    return branches


def traffic_paths(path, forward):
    """Split a continuous strip of asphalt wherever its traffic reverses."""
    coords = list(path.coords)
    start = 0
    direction = (coords[0], coords[1]) in forward
    for i in range(1, len(coords)):
        if i < len(coords) - 1 and ((coords[i], coords[i+1]) in forward) == direction:
            continue
        points = coords[start:i+1]
        yield LineString(points if direction else points[::-1]).simplify(0.38)
        start, direction = i, not direction


def main():
    pois, districts, names = {}, {}, {}
    food_types = {}
    streets, buildings = defaultdict(list), defaultdict(list)
    furniture = set()
    parks, water = [], []
    widths = {'service': 3.5, 'minor': 5, 'tertiary': 8, 'secondary': 12, 'primary': 13, 'trunk': 15}
    for layer, p, g in tiles():
        kind = p.get('class')
        if layer == 'transportation_name':
            name = p.get('name:ja') or p.get('name')
            if not name or kind not in widths:
                continue
            for part in parts(g.simplify(0.4), 'LineString'):
                if part.length > 4:
                    names.setdefault(name, []).append(line(part))
        elif layer in ('poi', 'place'):
            if g.geom_type != 'Point':
                continue
            x, z = round(g.x*10), round(g.y*10)
            name = p.get('name:ja') or p.get('name', '')
            en = p.get('name:en') or p.get('name:latin', '')
            if layer == 'poi' and p.get('subclass') in ('bus_stop','bicycle_rental','bicycle_parking','subway_entrance','parking'):
                furniture.add((x,z,p['subclass']))
            if not name:
                continue
            if layer == 'place' and kind == 'neighbourhood':
                districts[name] = [x, z, name, en or name]
            group = CATEGORY.get(p.get('subclass'))
            # Solamachi café closed in December 2022, still in the source tile.
            if name == "ムーミンカフェ" and abs(x-8090) < 50 and abs(z+7547) < 50:
                continue
            if group and (WEST+46)*10 < x < (EAST-46)*10 and (NORTH+46)*10 < z < (SOUTH-46)*10:
                pois[x,z,name] = (group, en if en != name else '', p.get('level',0))
                if group == 'dining':
                    food_types[x,z,name] = p.get('subclass')
        elif layer == 'building':
            h = p['render_height']
            # The tower and the sumo arena have their own meshes.
            if h < 290 and p['render_min_height'] < 4:
                buildings[h].extend(parts(g, 'Polygon'))
        elif layer == 'water' and kind != 'swimming_pool':
            water.append(g)
        elif layer == 'landcover':
            parks.append(g)
        elif kind in (*widths, 'path', 'rail', 'motorway'):
            if p.get('brunnel') == 'tunnel' or p.get('layer', 0) < 0 or p.get('subclass') == 'platform':
                continue
            streets[kind, p.get('oneway', 0)].extend(parts(g, 'LineString'))

    roads, walks, tracks, highway = [], [], [], []
    pavement, bridges, asphalt, centerlines = [], [], [], []
    for (kind, one), paths in streets.items():
        # Node the network at the mapped intersections, then join successive
        # segments of the same class for the traffic and walking paths.
        noded = union_all(paths, grid_size=0.1)
        # line_merge may reverse the geometry of one-way streets. Keep the
        # original order for vehicles, including reverse OSM ways (oneway=-1).
        if one and kind in widths:
            forward = {(b, a) if one == -1 else (a, b)
                       for piece in parts(noded, 'LineString')
                       for a, b in zip(piece.coords, piece.coords[1:])}
        for strip in parts(line_merge(noded), 'LineString'):
            path = strip.simplify(0.38)
            if path.length < 1:
                continue
            if kind == 'rail':
                tracks.append(line(path))
            elif kind == 'motorway':
                highway.append(line(path))
            elif kind == 'path':
                walks.append(line(path))
                pavement.append(path.buffer(1.05, quad_segs=2))
            else:
                w = widths[kind]
                if one and w >= 8:
                    w = {'tertiary': 7, 'secondary': 8, 'primary': 8.5, 'trunk': 10}[kind]
                # Tower View-dori has a single lane between broad sidewalks.
                if kind == 'minor' and abs(path.centroid.x - (856+path.centroid.y*0.07)) < 9 and path.length > 18:
                    w = 5.6
                if w >= 5:
                    centerlines.append(path)
                if one:
                    roads.extend([w, 1, line(part)] for part in traffic_paths(strip, forward) if part.length >= 1)
                else:
                    roads.append([w, 0, line(path)])
                strip = path.buffer(w/2, quad_segs=3)
                asphalt.append(strip)
                bridges.append(path.buffer(w/2+2.4, quad_segs=2))
    road = union_all(asphalt, grid_size=0.1).buffer(0.8, quad_segs=2).buffer(-0.8, quad_segs=2)
    # Correct the approximate carriageway with the survey where both
    # sources agree on the street. Keep through lanes open at map seams.
    houses = buildings_for_game(buildings, road, districts)
    carriageway, sidewalks = pavement_survey()
    lanes = union_all(centerlines, grid_size=.1).buffer(1.46, quad_segs=2)
    near_road = road.buffer(2.4, quad_segs=2)
    road = road.difference(sidewalks).union(carriageway.intersection(near_road)).union(lanes)
    road = road.buffer(.45, quad_segs=2).buffer(-.45, quad_segs=2)
    # The survey's upper pavement crosses the street below. Restore the
    # lower carriageway at each portal, the bridge has its own sidewalks.
    portal = LineString([(-691.8,252.5), (-703.4,277.55)])
    road = road.union(portal.buffer(3.48, quad_segs=2))
    sidewalks = sidewalks.difference(road)
    trails = union_all(pavement, grid_size=0.1)
    rivers = union_all(water, grid_size=0.1).difference(union_all(bridges, grid_size=0.1)).difference(trails)
    # On wide bridges the mapped deck can extend beyond the OSM buffer.
    rivers = rivers.difference(road).difference(sidewalks)
    green = union_all(parks, grid_size=0.1).difference(road).difference(rivers).difference(trails)
    blocks = BOUNDS.difference(road).difference(rivers)
    # Main mall pin. Individual indoor tenants do not get street windows.
    pois[12600, 2530, 'オリナス錦糸町'] = ('shop', 'Olinas Kinshicho', 1)
    branches = update_branches(pois)
    # Saved Peko orders refer to stores by index. Keep the original map's
    # sorted slots first and append the new districts in the same order.
    def listing(pin):
        x, z, _ = pin
        return (z <= -11240, x <= -11240 or z >= 11240, pin)
    pois = {pin: pois[pin] for pin in sorted(pois, key=listing)}
    details = [[i, *branches[key]] for i, key in enumerate(pois) if key in branches]
    shops = commerce(pois, houses, roads)
    # Keep delicatessens and food halls searchable, without dispatching a courier there.
    restaurants = [i for i, key in enumerate(pois) if food_types.get(key) in ('restaurant', 'fast_food')]
    data = dict(west=WEST, north=NORTH, south=SOUTH, east=EAST, roads=roads, walks=walks, tracks=tracks, highway=highway, buildings=houses,
                blocks=polygons(blocks), water=polygons(rivers), parks=polygons(green),
                guide=guidance(centerlines), stores=shops, restaurants=restaurants,
                branches=details, neighbourhoods=list(districts.values()),
                streetNames=sorted(names.items()), sidewalks=polygons(sidewalks),
                junctions=intersection_points(roads), furniture=sorted(furniture, key=lambda p: (p[1] < -11700, p[0] < -11700 or p[1] > 11700, p)))
    print({k:len(v) for k, v in data.items() if isinstance(v, list)})
    print('Address codes', sum(h[4] >= 0 for h in houses))
    with OUT.with_suffix('.tmp').open('w', encoding='utf8') as f:
        f.write('// © OpenStreetMap contributors, ODbL 1.0. Via OpenFreeMap / OpenMapTiles.\n')
        f.write('// https://www.openstreetmap.org/copyright — generated by scripts/build_tokyo.py\n')
        f.write('// Edited from 3D都市モデル（Project PLATEAU）墨田区（2025年度） / 国土交通省\n')
        f.write('// ' + PLATEAU + '\n')
        f.write('// Buildings: height, footprint, storeys, use, neighbourhood index, optional model.\n')
        f.write('// Stores: x, z, category, name, English alias, optional house, edge, offset, width.\n')
        f.write('// Retail data from https://www.mybasket.co.jp/shop/ (see build_tokyo.py).\n')
        f.write('// Guide: x, z, next node toward Skytree, adjacent nodes.\n')
        f.write('// Decimetres east and south of 35.703 N, 139.802 E. Widths and heights in metres.\n')
        f.write('const district = {\n')
        for k, v in data.items():
            if k == 'restaurants':
                f.write(f'  {k}: '+json.dumps(v, separators=(',', ':'))+',\n')
            elif isinstance(v, list):
                f.write(f'  {k}: [\n')
                for row in v:
                    f.write('    '+json.dumps(row, ensure_ascii=False, separators=(',', ':'))+',\n')
                f.write('  ],\n')
            else:
                f.write(f'  {k}: {v},\n')
        f.write('};\n')
    OUT.with_suffix('.tmp').replace(OUT)


if __name__ == '__main__':
    main()
