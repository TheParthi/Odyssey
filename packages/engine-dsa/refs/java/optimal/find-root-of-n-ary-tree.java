import java.util.*;

class Solution {
    public int solve(Row[] rows) {
        int total = 0;
        for (Row r : rows) {
            total += r.val;
            for (int k : r.kids) total -= k;
        }
        return total;
    }
}
