import java.util.*;

class Solution {
    public int[] solve(int[] windows, int[] queries) {
        int[] order = windows.clone();
        for (int q : queries) {
            int at = 0;
            while (order[at] != q) {
                at++;
            }
            for (int k = at; k > 0; k--) {
                order[k] = order[k - 1];
            }
            order[0] = q;
        }
        return order;
    }
}
