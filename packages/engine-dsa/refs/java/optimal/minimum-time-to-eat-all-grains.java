import java.util.*;

class Solution {
    private int[] hens, grains;

    private boolean canEat(long t) {
        int j = 0;
        for (int h : hens) {
            if (j == grains.length) return true;
            long reach = h + t;
            if (grains[j] < h) {
                long d = (long) h - grains[j];
                if (d > t) return false;
                reach = Math.max(h + t - 2 * d, h + (t - d) / 2);
            }
            while (j < grains.length && grains[j] <= reach) j++;
        }
        return j == grains.length;
    }

    public int solve(int[] hens, int[] grains) {
        Arrays.sort(hens);
        Arrays.sort(grains);
        this.hens = hens;
        this.grains = grains;
        long lo = 0, hi = Math.abs((long) hens[0] - grains[0]) + (long) grains[grains.length - 1] - grains[0];
        while (lo < hi) {
            long mid = (lo + hi) / 2;
            if (canEat(mid)) hi = mid; else lo = mid + 1;
        }
        return (int) lo;
    }
}
