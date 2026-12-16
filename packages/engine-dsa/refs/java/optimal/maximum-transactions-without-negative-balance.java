import java.util.*;

class Solution {
    public int solve(int[] transactions) {
        PriorityQueue<Integer> heap = new PriorityQueue<>();
        long balance = 0;
        int count = 0;
        for (int t : transactions) {
            balance += t;
            count++;
            if (t < 0) heap.add(t);
            if (balance < 0) { balance -= heap.poll(); count--; }
        }
        return count;
    }
}
