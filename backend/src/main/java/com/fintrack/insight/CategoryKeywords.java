package com.fintrack.insight;

import com.fintrack.common.dto.TxnType;
import java.text.Normalizer;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.Stream;

/**
 * Bảng từ khóa cố định, trỏ tới tên danh mục hệ thống trong V2__seed_categories.sql.
 * Từ khóa viết không dấu. Tránh từ dễ nhầm khi bỏ dấu, vd. "tra" vừa là "trà" vừa là "trả".
 */
final class CategoryKeywords {

    private record Entry(TxnType type, String category, String keyword) {}

    private static final List<Entry> ENTRIES = Stream.of(
                    entries(TxnType.EXPENSE, "Ăn uống",
                            "ca phe", "cafe", "coffee", "tra sua", "an sang", "an trua", "an toi", "an vat", "do an",
                            "com", "bun", "banh mi", "nha hang", "quan an", "an lau", "nuoc ngot", "di cho"),
                    entries(TxnType.EXPENSE, "Mua sắm",
                            "mua sam", "quan ao", "giay dep", "tui xach", "my pham", "shopee", "lazada", "tiki"),
                    entries(TxnType.EXPENSE, "Học tập",
                            "hoc phi", "hoc them", "khoa hoc", "giao trinh", "mua sach", "van phong pham"),
                    entries(TxnType.EXPENSE, "Đi lại",
                            "xang", "grab", "taxi", "xe buyt", "xe om", "gui xe", "ve xe", "ve tau", "ve may bay",
                            "sua xe"),
                    entries(TxnType.EXPENSE, "Giải trí",
                            "xem phim", "ve phim", "karaoke", "du lich", "netflix", "spotify", "choi game"),
                    entries(TxnType.EXPENSE, "Nhà ở", "tien nha", "tien phong", "tien tro", "thue nha", "thue phong"),
                    entries(TxnType.EXPENSE, "Hóa đơn",
                            "hoa don", "tien dien", "tien nuoc", "tien mang", "internet", "wifi", "dien thoai"),
                    entries(TxnType.EXPENSE, "Sức khỏe",
                            "mua thuoc", "nha thuoc", "kham benh", "benh vien", "nha khoa", "bao hiem y te", "gym"),
                    entries(TxnType.INCOME, "Lương", "luong"),
                    entries(TxnType.INCOME, "Thưởng", "thuong", "tien thuong", "luong thang 13"),
                    entries(TxnType.INCOME, "Làm thêm", "lam them", "part time", "freelance", "gia su", "day kem"))
            .flatMap(List::stream)
            // Từ khóa dài cụ thể hơn nên được xét trước, vd. "luong thang 13" trước "luong"
            .sorted(Comparator.comparingInt((Entry entry) -> entry.keyword().length()).reversed())
            .toList();

    private CategoryKeywords() {}

    /** Tên danh mục hệ thống khớp với ghi chú. Chỉ khớp trọn từ: "comment" không khớp "com". */
    static Optional<String> match(TxnType type, String note) {
        String words = " " + normalize(note) + " ";
        return ENTRIES.stream()
                .filter(entry -> entry.type() == type && words.contains(" " + entry.keyword() + " "))
                .map(Entry::category)
                .findFirst();
    }

    /** Chữ thường, bỏ dấu, mọi ký tự không phải chữ và số thành một dấu cách. */
    private static String normalize(String text) {
        return Normalizer.normalize(text.toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replace('đ', 'd')
                .replaceAll("[^a-z0-9]+", " ")
                .strip();
    }

    private static List<Entry> entries(TxnType type, String category, String... keywords) {
        return Stream.of(keywords).map(keyword -> new Entry(type, category, keyword)).toList();
    }
}
