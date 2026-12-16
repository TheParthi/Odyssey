import java.util.*;

class Solution {
    public int[] solve(int[][] customers) {
        int c = customers.length;
        Integer[] order = new Integer[c];
        for (int i = 0; i < c; i++) order[i] = i;
        Arrays.sort(order, (a, b) -> customers[a][0] != customers[b][0] ? Integer.compare(customers[a][0], customers[b][0]) : Integer.compare(a, b));
        PriorityQueue<int[]> busy = new PriorityQueue<>((a, b) -> a[0] != b[0] ? Integer.compare(a[0], b[0]) : Integer.compare(a[1], b[1]));
        PriorityQueue<Integer> free = new PriorityQueue<>();
        int[] out = new int[c + 1];
        int rooms = 0;
        for (int g : order) {
            while (!busy.isEmpty() && busy.peek()[0] < customers[g][0]) free.add(busy.poll()[1]);
            int room;
            if (!free.isEmpty()) room = free.poll();
            else room = ++rooms;
            out[g + 1] = room;
            busy.add(new int[] {customers[g][1], room});
        }
        out[0] = rooms;
        return out;
    }
}
