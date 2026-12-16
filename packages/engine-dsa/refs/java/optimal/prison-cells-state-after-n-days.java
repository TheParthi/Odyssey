import java.util.*;

class Solution {
    public int[] solve(int[] cells, int n) {
        int state = 0;
        for (int b : cells) state = state * 2 + b;
        Map<Integer, Integer> seen = new HashMap<>();
        int day = 0;
        while (day < n) {
            if (seen.containsKey(state)) {
                int period = day - seen.get(state);
                day = n - ((n - day) % period);
                seen.clear();
                continue;
            }
            seen.put(state, day);
            state = ~((state << 1) ^ (state >> 1)) & 126;
            day++;
        }
        int[] out = new int[8];
        for (int i = 0; i < 8; i++) out[i] = (state >> (7 - i)) & 1;
        return out;
    }
}
