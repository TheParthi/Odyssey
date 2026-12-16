import java.util.*;

class Solution {
    private int[] plates;

    private boolean canFinish(int k, int[] need, int i, List<List<Integer>> stacks, int w) {
        List<List<Integer>> st = new ArrayList<>();
        for (List<Integer> s : stacks) st.add(new ArrayList<>(s));
        int done = w;
        while (!st.isEmpty() && done < k && st.get(0).get(st.get(0).size() - 1) == need[done]) {
            st.get(0).remove(st.get(0).size() - 1);
            done++;
            if (st.get(0).isEmpty()) st.remove(0);
        }
        if (i == k) return done == k;
        for (int j = 0; j <= st.size(); j++) {
            if (j < st.size() && st.get(j).get(st.get(j).size() - 1) < plates[i]) continue;
            List<List<Integer>> next = new ArrayList<>();
            for (List<Integer> s : st) next.add(new ArrayList<>(s));
            if (j == next.size()) next.add(new ArrayList<>());
            next.get(j).add(plates[i]);
            if (canFinish(k, need, i + 1, next, done)) return true;
        }
        return false;
    }

    public int solve(int[] plates) {
        this.plates = plates;
        for (int k = 2; k <= plates.length; k++) {
            int[] need = Arrays.copyOf(plates, k);
            Arrays.sort(need);
            if (!canFinish(k, need, 0, new ArrayList<>(), 0)) return k - 1;
        }
        return plates.length;
    }
}
