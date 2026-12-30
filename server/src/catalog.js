// GET /api/catalog: services with their packages, extras, sample photos and
// reviews, for anyone. One statement, so that all four lists show one moment.
// Packages of the same price and reviews of the same day are ordered by id.
export function createReadCatalog({ pool }) {
  return async (req, res) => {
    const {
      rows: [catalog],
    } = await pool.query(
      `SELECT
         (SELECT coalesce(json_agg(json_build_object(
                   'id', s.id,
                   'name', s.name,
                   'description', s.description,
                   'fromPrice', offer.from_price,
                   'priceUnit', offer.price_unit,
                   'packages', offer.packages
                 ) ORDER BY s.position), '[]'::json)
            FROM gradstudio.services s
           CROSS JOIN LATERAL (
             SELECT min(p.price) AS from_price,
                    (array_agg(p.price_unit ORDER BY p.price, p.id COLLATE "C"))[1] AS price_unit,
                    coalesce(json_agg(json_build_object(
                      'id', p.id,
                      'name', p.name,
                      'shootType', p.shoot_type,
                      'price', p.price,
                      'priceUnit', p.price_unit,
                      'durationMinutes', p.duration_minutes,
                      'editedPhotos', p.edited_photos,
                      'includesMakeup', p.includes_makeup,
                      'description', p.description
                    ) ORDER BY p.price, p.id COLLATE "C"), '[]'::json) AS packages
               FROM gradstudio.packages p
              WHERE p.service_id = s.id
           ) offer) AS services,
         (SELECT coalesce(json_agg(json_build_object(
                   'id', e.id,
                   'name', e.name,
                   'price', e.price,
                   'description', e.description
                 ) ORDER BY e.position), '[]'::json)
            FROM gradstudio.extras e) AS extras,
         (SELECT coalesce(json_agg(json_build_object(
                   'id', f.id,
                   'title', f.title,
                   'imageUrl', f.image_url,
                   'alt', f.alt
                 ) ORDER BY f.position), '[]'::json)
            FROM gradstudio.sample_photos f) AS samples,
         (SELECT coalesce(json_agg(json_build_object(
                   'id', r.id,
                   'customerName', r.customer_name,
                   'serviceId', r.service_id,
                   'rating', r.rating,
                   'text', r.text,
                   'date', to_char(r.review_date, 'YYYY-MM-DD')
                 ) ORDER BY r.review_date DESC, r.id COLLATE "C"), '[]'::json)
            FROM gradstudio.reviews r) AS reviews`,
    );
    res.json(catalog);
  };
}
