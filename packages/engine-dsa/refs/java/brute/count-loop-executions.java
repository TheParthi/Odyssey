import java.util.*;

class Solution {
    public int[] solve(Query[] queries) {
        int[] out = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            String type = queries[q].op;
            int n = queries[q].a1;
            int ticks = 0;
            if (type.equals("A")) {
                for (int i = 1; i <= n; i++) ticks++;
            } else if (type.equals("B")) {
                for (int i = 1; i <= n; i++) {
                    for (int j = 1; j <= i; j++) ticks++;
                }
            } else if (type.equals("C")) {
                long i = 1;
                while (i <= n) {
                    ticks++;
                    i = 2 * i;
                }
            } else {
                for (int i = 1; i <= n; i++) {
                    long j = 1;
                    while (j <= n) {
                        ticks++;
                        j = 2 * j;
                    }
                }
            }
            out[q] = ticks;
        }
        return out;
    }
}
