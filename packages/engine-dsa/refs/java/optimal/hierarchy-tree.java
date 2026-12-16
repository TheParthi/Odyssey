import java.util.*;

class Solution {
    public int solve(int n, int[] p) {
        List<List<Integer>> kids = new ArrayList<>();
        for (int i = 0; i <= n; i++) kids.add(new ArrayList<>());
        List<Integer> level = new ArrayList<>();
        for (int i = 1; i <= n; i++) {
            if (p[i - 1] == -1) level.add(i);
            else kids.get(p[i - 1]).add(i);
        }
        int groups = 0;
        while (!level.isEmpty()) {
            groups++;
            List<Integer> next = new ArrayList<>();
            for (int boss : level) next.addAll(kids.get(boss));
            level = next;
        }
        return groups;
    }
}
