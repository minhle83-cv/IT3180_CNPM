package com.fintrack.category;

import com.fintrack.common.dto.TxnType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    @Query("""
            select c from Category c
            where (c.userId is null and c.hidden = false
                or c.userId = :userId and (c.hidden = false or :includeHidden = true))
              and (:type is null or c.type = :type)
            order by c.id
            """)
    List<Category> listVisible(long userId, TxnType type, boolean includeHidden);

    @Query("select c from Category c where c.id = :id and (c.userId is null or c.userId = :userId)")
    Optional<Category> findAccessible(long userId, long id);

    @Query("select c from Category c where c.id in :ids and (c.userId is null or c.userId = :userId)")
    List<Category> findAccessibleByIds(Long userId, Collection<Long> ids);

    Optional<Category> findByIdAndUserId(long id, Long userId);

    Optional<Category> findByUserIdAndTypeAndName(Long userId, TxnType type, String name);

    List<Category> findByUserIdIsNullOrderById();
}
