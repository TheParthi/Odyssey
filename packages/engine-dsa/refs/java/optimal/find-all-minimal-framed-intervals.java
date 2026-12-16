import java.util.*;

class Solution {
    public int[][] solve(int[] seq) {
        int n = seq.length;
        int[] mins = new int[n], maxs = new int[n];
        int minTop = 0, maxTop = 0;
        Map<Integer, ArrayList<Integer>> byKey = new HashMap<>();
        List<int[]> result = new ArrayList<>();
        int lastL = -1;
        for (int R = 0; R < n; R++) {
            while (maxTop > 0 && seq[maxs[maxTop - 1]] < seq[R]) maxTop--;
            int fence = maxTop > 0 ? maxs[maxTop - 1] : -1;
            maxs[maxTop++] = R;
            while (minTop > 0 && seq[mins[minTop - 1]] > seq[R]) {
                int gone = mins[--minTop];
                ArrayList<Integer> g = byKey.get(seq[gone] - gone);
                g.remove(g.size() - 1);
            }
            int key = seq[R] - R;
            ArrayList<Integer> same = byKey.computeIfAbsent(key, z -> new ArrayList<>());
            int L = same.isEmpty() ? -1 : same.get(same.size() - 1);
            if (L > fence && L > lastL) {
                result.add(new int[] { L + 1, R + 1 });
                lastL = L;
            }
            same.add(R);
            mins[minTop++] = R;
        }
        return result.toArray(new int[0][]);
    }
}
