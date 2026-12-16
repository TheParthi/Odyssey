import java.util.*;

class Solution {
    public int solve(String first, String second) {
        int[] firstAt = new int[128], lastAt = new int[128];
        Arrays.fill(firstAt, -1); Arrays.fill(lastAt, -1);
        for (int i = first.length() - 1; i >= 0; i--) firstAt[first.charAt(i)] = i;
        for (int x = 0; x < second.length(); x++) lastAt[second.charAt(x)] = x;
        int best = Integer.MAX_VALUE, count = 0;
        for (int ch = 0; ch < 128; ch++) {
            if (firstAt[ch] < 0 || lastAt[ch] < 0) continue;
            int diff = firstAt[ch] - lastAt[ch];
            if (diff < best) { best = diff; count = 1; } else if (diff == best) count++;
        }
        return count;
    }
}
