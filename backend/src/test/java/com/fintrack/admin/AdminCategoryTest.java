package com.fintrack.admin;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fintrack.category.Category;
import com.fintrack.category.CategoryRepository;
import com.fintrack.category.CategoryService;
import com.fintrack.category.dto.CategoryRequest;
import com.fintrack.category.dto.CategoryUpdateRequest;
import com.fintrack.common.dto.TxnType;
import com.fintrack.common.exception.AppException;
import com.fintrack.common.security.Role;
import com.fintrack.support.IntegrationTest;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** CategoryService do Minh viết, ở đây giả lập: chỉ kiểm tra API gọi đúng và trả đúng lỗi. */
class AdminCategoryTest extends IntegrationTest {

    private static final AppException PROTECTED =
            AppException.conflict("CATEGORY_PROTECTED", "Không thể sửa hoặc ẩn danh mục này");

    @MockitoBean private CategoryService categoryService;
    @Autowired private CategoryRepository categoryRepository;
    private String admin;
    private Category other;

    @BeforeEach
    void setUp() {
        admin = bearer(createUser("sep@example.com", Role.ADMIN));
        other = categoryRepository.findById(systemCategoryId("Khác", "EXPENSE")).orElseThrow();
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String json) throws Exception {
        return mvc.perform(request.header("Authorization", admin).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void nguoiDungThuong_bi403() throws Exception {
        String user = bearer(createUser("an@example.com"));
        mvc.perform(get("/api/admin/categories").header("Authorization", user)).andExpect(status().isForbidden());
        mvc.perform(delete("/api/admin/categories/1").header("Authorization", user)).andExpect(status().isForbidden());
        verifyNoInteractions(categoryService);
    }

    @Test
    void xemVaTaoDanhMuc() throws Exception {
        when(categoryService.listSystem()).thenReturn(List.of(other));
        mvc.perform(get("/api/admin/categories").header("Authorization", admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].system").value(true))
                .andExpect(jsonPath("$.data[0].protected").value(true));

        when(categoryService.createSystem(new CategoryRequest("Thú cưng", TxnType.EXPENSE, "cat"))).thenReturn(other);
        send(post("/api/admin/categories"), """
                {"name": "Thú cưng", "type": "EXPENSE", "icon": "cat"}""").andExpect(status().isCreated());
        send(post("/api/admin/categories"), "{}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.length()").value(3));
    }

    @Test
    void danhMucKhac_khongSuaKhongAnDuoc() throws Exception {
        when(categoryService.updateSystem(eq(other.getId()), any(CategoryUpdateRequest.class)))
                .thenThrow(PROTECTED);
        doThrow(PROTECTED).when(categoryService).hideSystem(other.getId());
        send(put("/api/admin/categories/" + other.getId()), """
                {"name": "Khác", "icon": "ellipsis", "hidden": true}""")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CATEGORY_PROTECTED"));
        mvc.perform(delete("/api/admin/categories/" + other.getId()).header("Authorization", admin))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CATEGORY_PROTECTED"));
    }

    @Test
    void anDanhMuc_tra204() throws Exception {
        mvc.perform(delete("/api/admin/categories/5").header("Authorization", admin)).andExpect(status().isNoContent());
        verify(categoryService).hideSystem(5);
    }
}
