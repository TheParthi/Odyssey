import java.util.*;

class Solution {
    public int solve(int[] piles) {
        int[] a = piles.clone();
        Arrays.sort(a);
        int total = 0;
        for (int i = a.length / 3; i < a.length; i += 2) total += a[i];
        return total;
    }
}
