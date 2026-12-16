import java.util.*;

class Solution {
    public int solve(Row[] rows) {
        int root = -1;
        for (int i = 0; i < rows.length; i++) {
            boolean found = false;
            for (int j = 0; j < rows.length; j++) {
                for (int k : rows[j].kids) {
                    if (k == rows[i].val) found = true;
                }
            }
            if (!found) root = rows[i].val;
        }
        return root;
    }
}
