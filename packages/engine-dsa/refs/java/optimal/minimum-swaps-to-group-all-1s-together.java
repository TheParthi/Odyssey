import java.util.*;

class Solution {
    public int solve(int[] data) {
        int ones = 0;
        for (int x : data) ones += x;
        int inside = 0, most = 0;
        for (int right = 0; right < data.length; right++) {
            inside += data[right];
            if (right >= ones) inside -= data[right - ones];
            most = Math.max(most, inside);
        }
        return ones - most;
    }
}
