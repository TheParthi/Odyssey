import java.util.*;

class Solution {
    public int solve(int[] bits, int[] pattern) {
        int m = pattern.length;
        Deque<Integer> last = new ArrayDeque<>();
        int index = 0, pos = 0;
        while (true) {
            last.addLast(bits[pos % bits.length]);
            pos++;
            index++;
            if (last.size() > m) last.removeFirst();
            if (last.size() < m) continue;
            int k = 0;
            for (int bit : last) {
                if (bit != pattern[k]) break;
                k++;
            }
            if (k == m) return index - m;
        }
    }
}
