import java.util.*;

class Solution {
    public int solve(int[] hens, int[] grains) {
        Arrays.sort(hens);
        Arrays.sort(grains);
        int t = 0;
        while (true) {
            if (canEat(hens, grains, t)) {
                return t;
            }
            t++;
        }
    }

    private boolean canEat(int[] hens, int[] grains, int t) {
        int j = 0;
        for (int h : hens) {
            if (j == grains.length) {
                return true;
            }
            long reach = (long) h + t;
            if (grains[j] < h) {
                long d = (long) h - grains[j];
                if (d > t) {
                    return false;
                }
                reach = Math.max(h + t - 2 * d, h + (t - d) / 2);
            }
            while (j < grains.length && grains[j] <= reach) {
                j++;
            }
        }
        return j == grains.length;
    }
}
