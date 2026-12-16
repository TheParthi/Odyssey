import java.util.*;

class Solution {
    public int solve(int[] people, int limit) {
        int[] w = people.clone();
        Arrays.sort(w);
        int lo = 0, hi = w.length - 1, boats = 0;
        while (lo <= hi) {
            if (w[lo] + w[hi] <= limit) lo++;
            hi--;
            boats++;
        }
        return boats;
    }
}
