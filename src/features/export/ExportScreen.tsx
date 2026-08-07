import { View, TouchableOpacity, Alert } from 'react-native';
import { useState } from 'react';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { printToFileAsync } from 'expo-print';
import { useTransactionRepository } from '@/src/db/repositories/transactionRepository';
import { useAccountRepository } from '@/src/db/repositories/accountRepository';
import { Screen } from '@/src/components/Screen';
import { ThemedText } from '@/src/components/ThemedText';
import { formatCurrency, formatDate } from '@/src/utils/formatters';
import { Feather } from '@expo/vector-icons';

export default function ExportScreen() {
  const [loading, setLoading] = useState(false);
  const txRepo = useTransactionRepository();
  const accRepo = useAccountRepository();

  const exportCSV = async () => {
    setLoading(true);
    try {
      const transactions = await txRepo.getAllTransactions();
      const accounts = await accRepo.getAllAccounts();

      const accountMap = new Map(accounts.map((a) => [a.id, a.name]));

      let csv = 'Date,Type,Category,Amount,Account,Note\n';
      transactions.forEach((tx) => {
        const accountName = accountMap.get(tx.accountId) || 'Unknown';
        csv += `${tx.date},${tx.type},${tx.category},${tx.amount},${accountName},"${tx.note || ''}"\n`;
      });

      const file = new File(Paths.document, `transactions_${Date.now()}.csv`);
      file.write(csv);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri);
      } else {
        Alert.alert('Success', `CSV saved to ${file.uri}`);
      }
    } catch (error) {
      console.error('Export CSV failed:', error);
      Alert.alert('Error', 'Failed to export CSV');
    } finally {
      setLoading(false);
    }
  };

  const exportJSON = async () => {
    setLoading(true);
    try {
      const [transactions, accounts] = await Promise.all([
        txRepo.getAllTransactions(),
        accRepo.getAllAccounts(),
      ]);

      const backup = {
        version: '1.0',
        exportDate: new Date().toISOString(),
        data: {
          accounts,
          transactions,
        },
      };

      const file = new File(Paths.document, `backup_${Date.now()}.json`);
      file.write(JSON.stringify(backup, null, 2));

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri);
      } else {
        Alert.alert('Success', `Backup saved to ${file.uri}`);
      }
    } catch (error) {
      console.error('Export JSON failed:', error);
      Alert.alert('Error', 'Failed to create backup');
    } finally {
      setLoading(false);
    }
  };

  const exportPDF = async () => {
    setLoading(true);
    try {
      const [transactions, accounts] = await Promise.all([
        txRepo.getAllTransactions(),
        accRepo.getAllAccounts(),
      ]);

      const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);
      const totalIncome = transactions
        .filter((t) => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
      const totalExpense = transactions
        .filter((t) => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

      const html = `
        <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; padding: 20px; }
              h1 { color: #3B82F6; }
              table { width: 100%; border-collapse: collapse; margin-top: 20px; }
              th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
              th { background-color: #3B82F6; color: white; }
              .summary { margin: 20px 0; padding: 15px; background: #F3F4F6; border-radius: 8px; }
            </style>
          </head>
          <body>
            <h1>Money Tracker Report</h1>
            <p>Generated: ${formatDate(new Date().toISOString())}</p>

            <div class="summary">
              <h2>Summary</h2>
              <p><strong>Total Balance:</strong> ${formatCurrency(totalBalance)}</p>
              <p><strong>Total Income:</strong> ${formatCurrency(totalIncome)}</p>
              <p><strong>Total Expense:</strong> ${formatCurrency(totalExpense)}</p>
              <p><strong>Net:</strong> ${formatCurrency(totalIncome - totalExpense)}</p>
            </div>

            <h2>Accounts</h2>
            <table>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Balance</th>
              </tr>
              ${accounts
                .map(
                  (acc) => `
                <tr>
                  <td>${acc.name}</td>
                  <td>${acc.type}</td>
                  <td>${formatCurrency(acc.balance)}</td>
                </tr>
              `
                )
                .join('')}
            </table>

            <h2>Recent Transactions</h2>
            <table>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Category</th>
                <th>Amount</th>
              </tr>
              ${transactions
                .slice(0, 50)
                .map(
                  (tx) => `
                <tr>
                  <td>${formatDate(tx.date)}</td>
                  <td>${tx.type}</td>
                  <td>${tx.category}</td>
                  <td>${formatCurrency(tx.amount)}</td>
                </tr>
              `
                )
                .join('')}
            </table>
          </body>
        </html>
      `;

      const { uri } = await printToFileAsync({ html });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri);
      } else {
        Alert.alert('Success', `PDF saved to ${uri}`);
      }
    } catch (error) {
      console.error('Export PDF failed:', error);
      Alert.alert('Error', 'Failed to generate PDF');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen scroll scrollProps={{ contentContainerStyle: { padding: 16 } }} edges={['bottom']}>
      <ThemedText variant="title" className="mb-4">
        Export & Backup
      </ThemedText>

      <ThemedText variant="body" className="mb-4 text-gray-600 dark:text-gray-400">
        Export your financial data or create a backup to restore later.
      </ThemedText>

      <TouchableOpacity
        onPress={exportCSV}
        disabled={loading}
        className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-3 flex-row items-center"
      >
        <View className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-full items-center justify-center mr-4">
          <Feather name="file-text" size={24} color="#10B981" />
        </View>
        <View className="flex-1">
          <ThemedText variant="subtitle">Export CSV</ThemedText>
          <ThemedText variant="caption">Transaction data in spreadsheet format</ThemedText>
        </View>
        <Feather name="chevron-right" size={20} color="#9CA3AF" />
      </TouchableOpacity>

      <TouchableOpacity
        onPress={exportJSON}
        disabled={loading}
        className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-3 flex-row items-center"
      >
        <View className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full items-center justify-center mr-4">
          <Feather name="database" size={24} color="#3B82F6" />
        </View>
        <View className="flex-1">
          <ThemedText variant="subtitle">Full Backup (JSON)</ThemedText>
          <ThemedText variant="caption">All data for restore</ThemedText>
        </View>
        <Feather name="chevron-right" size={20} color="#9CA3AF" />
      </TouchableOpacity>

      <TouchableOpacity
        onPress={exportPDF}
        disabled={loading}
        className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-3 flex-row items-center"
      >
        <View className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full items-center justify-center mr-4">
          <Feather name="file" size={24} color="#EF4444" />
        </View>
        <View className="flex-1">
          <ThemedText variant="subtitle">PDF Report</ThemedText>
          <ThemedText variant="caption">Printable financial summary</ThemedText>
        </View>
        <Feather name="chevron-right" size={20} color="#9CA3AF" />
      </TouchableOpacity>

      {loading && (
        <View className="mt-4 items-center">
          <ThemedText variant="caption" className="text-blue-600">
            Processing...
          </ThemedText>
        </View>
      )}
    </Screen>
  );
}