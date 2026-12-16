import java.util.*;

class Solution {
    int[] arr;
    int fewest(int d, int last) {
        if (d == arr.length) return 0;
        int best = 1 + fewest(d + 1, 0);
        if ((arr[d] & 1) != 0 && last != 1) best = Math.min(best, fewest(d + 1, 1));
        if ((arr[d] & 2) != 0 && last != 2) best = Math.min(best, fewest(d + 1, 2));
        return best;
    }
    public int solve(int[] arr) {
        this.arr = arr;
        return fewest(0, 0);
    }
}
