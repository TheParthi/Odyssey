import java.util.*;

class Solution {
    public int solve(int l, int r) {
        int x = 0;
        for (long v = l; v <= r; v++) x ^= (int) v;
        return x;
    }
}
