import java.util.*;

class Solution {
    public int solve(Row[] rows) {
        Set<Integer> isChild = new HashSet<>();
        for (Row row : rows) {
            for (int k : row.kids) isChild.add(k);
        }
        int root = -1;
        for (Row row : rows) {
            if (!isChild.contains(row.val)) root = row.val;
        }
        return root;
    }
}
