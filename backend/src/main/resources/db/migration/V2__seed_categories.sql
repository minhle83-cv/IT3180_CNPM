-- Danh mục hệ thống ban đầu. icon là tên icon của lucide-react.
INSERT INTO categories (name, type, icon, is_protected) VALUES
    ('Ăn uống',        'EXPENSE', 'utensils',        FALSE),
    ('Mua sắm',        'EXPENSE', 'shopping-bag',    FALSE),
    ('Học tập',        'EXPENSE', 'graduation-cap',  FALSE),
    ('Đi lại',         'EXPENSE', 'bus',             FALSE),
    ('Giải trí',       'EXPENSE', 'gamepad-2',       FALSE),
    ('Nhà ở',          'EXPENSE', 'house',           FALSE),
    ('Hóa đơn',        'EXPENSE', 'receipt',         FALSE),
    ('Sức khỏe',       'EXPENSE', 'heart-pulse',     FALSE),
    ('Khác',           'EXPENSE', 'ellipsis',        TRUE),
    ('Lương',          'INCOME',  'wallet',          FALSE),
    ('Thưởng',         'INCOME',  'gift',            FALSE),
    ('Làm thêm',       'INCOME',  'briefcase',       FALSE),
    ('Khác',           'INCOME',  'ellipsis',        TRUE);
