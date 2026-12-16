import java.util.*;

class Solution {
    public boolean solve(int[] piles) {
        int k = 0;
        while (k < piles.length && piles[k] == 1) k++;
        if (k == piles.length) return k % 2 == 1;
        return k % 2 == 0;
    }
}
