import java.util.*;

class Solution {
    public int solve(int k, int digit1, int digit2) {
        int[] ds = digit1 == digit2 ? new int[]{digit1} : new int[]{Math.min(digit1, digit2), Math.max(digit1, digit2)};
        ArrayList<Integer> queue = new ArrayList<>();
        for (int d : ds) if (d > 0) queue.add(d);
        int head = 0;
        while (head < queue.size()) {
            int x = queue.get(head++);
            if (x > k && x % k == 0) return x;
            for (int d : ds) {
                int y = x * 10 + d;
                if (y <= 99999) queue.add(y);
            }
        }
        return -1;
    }
}
