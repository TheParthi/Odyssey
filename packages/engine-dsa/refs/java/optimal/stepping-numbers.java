import java.util.*;

class Solution {
    public int[] solve(int low, int high) {
        List<Integer> result = new ArrayList<>();
        if (low == 0) result.add(0);
        ArrayDeque<Long> queue = new ArrayDeque<>();
        for (long d = 1; d <= 9; d++) queue.add(d);
        while (!queue.isEmpty()) {
            long x = queue.poll();
            if (x >= low && x <= high) result.add((int) x);
            long d = x % 10;
            if (d > 0 && x * 10 + d - 1 <= high) queue.add(x * 10 + d - 1);
            if (d < 9 && x * 10 + d + 1 <= high) queue.add(x * 10 + d + 1);
        }
        int[] out = new int[result.size()];
        for (int i = 0; i < out.length; i++) out[i] = result.get(i);
        return out;
    }
}
