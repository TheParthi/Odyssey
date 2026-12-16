import java.util.*;

class Solution {
    public int[] solve(int[][] customers) {
        int n = customers.length;
        Integer[] order = new Integer[n];
        for (int i = 0; i < n; i++) order[i] = i;
        Arrays.sort(order, (a, b) -> customers[a][0] != customers[b][0] ? Integer.compare(customers[a][0], customers[b][0]) : Integer.compare(a, b));
        List<Integer> until = new ArrayList<>();
        int[] room = new int[n];
        for (int g : order) {
            int r = 0;
            while (r < until.size() && until.get(r) >= customers[g][0]) r++;
            if (r == until.size()) until.add(0);
            until.set(r, customers[g][1]);
            room[g] = r + 1;
        }
        int[] out = new int[n + 1];
        out[0] = until.size();
        for (int i = 0; i < n; i++) out[i + 1] = room[i];
        return out;
    }
}
