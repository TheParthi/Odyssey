import java.util.*;

class Solution {
    public int[] solve(int a, int b, int[][] queries) {
        int x = a, y = b;
        while (y != 0) { int r = x % y; x = y; y = r; }
        int g = x;
        List<Integer> list = new ArrayList<>();
        for (long d = 1; d * d <= g; d++) {
            if (g % d == 0) { list.add((int) d); if (d * d != g) list.add((int) (g / d)); }
        }
        Collections.sort(list);
        int[] divs = new int[list.size()];
        for (int i = 0; i < divs.length; i++) divs[i] = list.get(i);
        int[] answers = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            int low = queries[q][0], high = queries[q][1];
            int lo = 0, hi = divs.length - 1, pos = -1;
            while (lo <= hi) {
                int mid = (lo + hi) >> 1;
                if (divs[mid] <= high) { pos = mid; lo = mid + 1; } else hi = mid - 1;
            }
            answers[q] = pos >= 0 && divs[pos] >= low ? divs[pos] : -1;
        }
        return answers;
    }
}
