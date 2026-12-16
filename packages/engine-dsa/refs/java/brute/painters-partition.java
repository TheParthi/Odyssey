import java.util.*;

class Solution {
    public int solve(int[] boards, int painters, int time) {
        long cap = Arrays.stream(boards).max().getAsInt();
        while (true) {
            int used = 1;
            long load = 0;
            for (int b : boards) {
                if (load + b > cap) {
                    used++;
                    load = b;
                } else load += b;
            }
            if (used <= painters) return (int) ((cap * time) % 10000003);
            cap++;
        }
    }
}
