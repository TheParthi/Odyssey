import java.util.*;

class Solution {
    public int solve(int[] bloom, int k, int m) {
        if ((long) m * k > bloom.length) return -1;
        int first = Arrays.stream(bloom).min().getAsInt(), last = Arrays.stream(bloom).max().getAsInt();
        for (int d = first; d < last; d++) {
            int run = 0, made = 0;
            for (int day : bloom) {
                if (day <= d) {
                    if (++run == k) {
                        made++;
                        run = 0;
                    }
                } else run = 0;
            }
            if (made >= m) return d;
        }
        return last;
    }
}
